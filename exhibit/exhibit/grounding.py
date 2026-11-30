"""Grounding, conflict detection and claim verification.

These are deliberately transparent heuristics (IDF-weighted term recall plus
numeric consistency) rather than a black-box NLI model: every verdict can be
explained to the user by pointing at the exact words and numbers involved.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from dataclasses import dataclass, field

from .text import Quantity, content_terms, extract_quantities, normalize_quantity

IdfFn = Callable[[str], float]


def _is_numeric_term(term: str) -> bool:
    return any(ch.isdigit() for ch in term) and not any(ch.isalpha() for ch in term)


def topical_terms(text: str) -> set[str]:
    """Content terms minus bare numbers: what a sentence is *about*."""
    return {t for t in content_terms(text) if not _is_numeric_term(t)}


def weighted_recall(needles: set[str], haystack: set[str], idf: IdfFn) -> float:
    """Share of ``needles`` (IDF-weighted) that appear in ``haystack``."""
    if not needles:
        return 0.0
    total = sum(idf(t) for t in needles)
    if total <= 0:
        return 0.0
    return sum(idf(t) for t in needles if t in haystack) / total


def weighted_jaccard(a: set[str], b: set[str], idf: IdfFn) -> float:
    union = a | b
    if not union:
        return 0.0
    return sum(idf(t) for t in a & b) / max(sum(idf(t) for t in union), 1e-9)


# --------------------------------------------------------------------------- #
# Numeric consistency
# --------------------------------------------------------------------------- #


@dataclass
class NumericCheck:
    matched: list[str] = field(default_factory=list)
    mismatched: list[tuple[str, str]] = field(default_factory=list)  # (claim value, evidence value)

    @property
    def contradicts(self) -> bool:
        return bool(self.mismatched) and not self.matched


def compare_quantities(claim: Iterable[Quantity], evidence: Iterable[Quantity]) -> NumericCheck:
    check = NumericCheck()
    by_unit: dict[str, list[tuple[float, Quantity]]] = {}
    for q in evidence:
        val, base_unit = normalize_quantity(q)
        by_unit.setdefault(base_unit, []).append((val, q))
    for cq in claim:
        cval, base_unit = normalize_quantity(cq)
        same_unit = by_unit.get(base_unit, [])
        if not same_unit:
            continue
        hit = next((eq for eval_, eq in same_unit if abs(eval_ - cval) < 1e-6), None)
        if hit:
            check.matched.append(cq.text)
        else:
            check.mismatched.append((cq.text, same_unit[0][1].text))
    return check


# --------------------------------------------------------------------------- #
# Support scoring
# --------------------------------------------------------------------------- #


@dataclass
class Support:
    score: float  # 0..1, how well the evidence backs the claim
    relation: str  # "supports" | "contradicts" | "related" | "unrelated"
    coverage: float
    numeric: NumericCheck

    @property
    def verified(self) -> bool:
        return self.relation == "supports"


def support(claim: str, evidence: str, idf: IdfFn, *, context: str = "") -> Support:
    """Score how well ``evidence`` (optionally with surrounding ``context`` such as
    its section heading) supports ``claim``."""
    claim_terms = topical_terms(claim)
    ev_terms = topical_terms(evidence) | topical_terms(context)
    coverage = weighted_recall(claim_terms, ev_terms, idf)
    numeric = compare_quantities(extract_quantities(claim), extract_quantities(evidence))

    score = coverage
    if numeric.matched:
        score = min(1.0, score + 0.15)
    if numeric.contradicts:
        relation = "contradicts" if coverage >= 0.45 else "related"
        score *= 0.25
    elif score >= 0.6:
        relation = "supports"
    elif score >= 0.3:
        relation = "related"
    else:
        relation = "unrelated"
    return Support(round(score, 3), relation, round(coverage, 3), numeric)


# --------------------------------------------------------------------------- #
# Conflict detection across documents
# --------------------------------------------------------------------------- #


@dataclass
class EvidenceSentence:
    text: str
    doc_id: str
    doc_title: str
    start: int
    end: int
    effective_date: str | None = None
    chunk_index: int = -1
    heading: str = ""


@dataclass
class Conflict:
    topic: str
    unit: str
    a: EvidenceSentence
    b: EvidenceSentence
    a_values: list[str]
    b_values: list[str]
    similarity: float
    newer: str | None  # "a" | "b" | None when dates are unknown/equal

    @property
    def resolution(self) -> str:
        if self.newer is None:
            return "Sources disagree and neither is dated - verify with the document owner."
        winner = self.a if self.newer == "a" else self.b
        return f"“{winner.doc_title}” is newer ({winner.effective_date}) and likely supersedes the other source."


def _topic_label(a: str, b: str, shared: set[str], idf: IdfFn, limit: int = 3) -> str:
    """Human-readable topic: original words from ``a`` whose stems are shared."""
    from .text import stem  # local import keeps the public surface small

    words: list[tuple[float, int, str]] = []
    seen: set[str] = set()
    for i, raw in enumerate(a.replace("—", " ").split()):
        w = raw.strip(".,;:()[]*`\"'|").lower()
        s = stem(w)
        if s in shared and s not in seen and w.isalpha():
            seen.add(s)
            words.append((idf(s), i, w))
    best = sorted(words, reverse=True)[:limit]
    return " ".join(w for _, _, w in sorted(best, key=lambda x: x[1])) or "related figures"


def detect_conflicts(
    sentences: list[EvidenceSentence],
    idf: IdfFn,
    *,
    min_similarity: float = 0.3,
    focus_terms: set[str] | None = None,
) -> list[Conflict]:
    """Find pairs of sentences from *different* documents that talk about the same
    thing (high topical overlap) but state different quantities of the same unit.

    ``focus_terms`` (e.g. the user's query terms) restricts the search to
    sentences relevant to the current question.
    """
    candidates = []
    for s in sentences:
        qs = extract_quantities(s.text)
        if not qs:
            continue
        terms = topical_terms(s.text) | topical_terms(s.heading)
        if focus_terms and not (terms & focus_terms):
            continue
        candidates.append((s, qs, terms))

    found: list[Conflict] = []
    for i in range(len(candidates)):
        sa, qa, ta = candidates[i]
        for j in range(i + 1, len(candidates)):
            sb, qb, tb = candidates[j]
            if sa.doc_id == sb.doc_id:
                continue
            sim = weighted_jaccard(ta, tb, idf)
            if sim < min_similarity:
                continue
            norm_a = [(normalize_quantity(q), q) for q in qa]
            norm_b = [(normalize_quantity(q), q) for q in qb]
            units_a = {u for (_, u), _ in norm_a}
            for base_unit in units_a & {u for (_, u), _ in norm_b}:
                va = {v for (v, u), _ in norm_a if u == base_unit}
                vb = {v for (v, u), _ in norm_b if u == base_unit}
                if any(abs(a - b) < 1e-6 for a in va for b in vb):
                    continue  # they agree on at least one figure (even across converted units)
                newer = None
                if sa.effective_date and sb.effective_date and sa.effective_date != sb.effective_date:
                    newer = "a" if sa.effective_date > sb.effective_date else "b"
                display_unit = next((q.unit for (_, u), q in norm_a if u == base_unit), base_unit)
                found.append(Conflict(
                    topic=_topic_label(sa.text, sb.text, ta & tb, idf),
                    unit=display_unit,
                    a=sa,
                    b=sb,
                    a_values=[q.text for (_, u), q in norm_a if u == base_unit],
                    b_values=[q.text for (_, u), q in norm_b if u == base_unit],
                    similarity=round(sim, 3),
                    newer=newer,
                ))

    # Greedy de-duplication: each sentence participates in at most one conflict
    # (its most similar counterpart), so overlapping chunks don't spam results.
    used: set[tuple[str, int]] = set()
    result: list[Conflict] = []
    for c in sorted(found, key=lambda c: -c.similarity):
        ka, kb = (c.a.doc_id, c.a.start), (c.b.doc_id, c.b.start)
        if ka in used or kb in used:
            continue
        used.update((ka, kb))
        result.append(c)
    return result
