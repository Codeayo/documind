"""Text primitives: tokenization, light stemming, sentence segmentation, numbers.

Everything here is deterministic and dependency-free so the retrieval stack can
run fully offline. Tokenization deliberately preserves compound identifiers such
as ``BL-4011`` or ``v2.3.1`` because exact-match lookups on codes are exactly
where pure vector search tends to fail.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

STOPWORDS = frozenset(
    """
    a about above after again against all am an and any are as at be because been
    before being below between both but by can could did do does doing down during
    each few for from further had has have having he her here hers herself him
    himself his how i if in into is it its itself just me more most my myself no nor
    not of off on once only or other our ours ourselves out over own same she should
    so some such than that the their theirs them themselves then there these they
    this those through to too under until up very was we were what when where which
    while who whom why will with would you your yours yourself yourselves also may
    must shall per via within without upon onto us does done get gets got
    """.split()
)

# Compound tokens keep internal separators: "bl-4011", "v2.3", "user_id", "99.95".
_TOKEN_RE = re.compile(r"[a-z0-9]+(?:[-_.:/][a-z0-9]+)*")
_PART_RE = re.compile(r"[a-z0-9]+")

_NUMBER_WORDS = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
    "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16, "seventeen": 17,
    "eighteen": 18, "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40,
    "fifty": 50, "sixty": 60, "ninety": 90, "hundred": 100,
}


def stem(token: str) -> str:
    """A tiny, conservative suffix stripper (not full Porter).

    Its goal is to collapse common inflections (refunds/refunded/refunding) while
    never touching identifiers or numbers.
    """
    if len(token) <= 3 or not token.isalpha():
        return token
    for suffix, repl, min_len in (
        ("ies", "y", 5),
        ("sses", "ss", 5),
        ("ing", "", 6),
        ("edly", "", 7),
        ("ed", "", 5),
        ("ly", "", 6),
        ("es", "", 5),
        ("s", "", 4),
    ):
        if token.endswith(suffix) and len(token) >= min_len:
            if suffix == "s" and token.endswith(("ss", "us", "is")):
                return token
            if suffix == "es" and not token.endswith(("ches", "shes", "xes", "zes", "sses")):
                continue
            base = token[: len(token) - len(suffix)] + repl
            # Undouble a trailing consonant: "stopped" -> "stopp" -> "stop".
            if suffix in ("ing", "ed") and len(base) > 3 and base[-1] == base[-2] and base[-1] not in "lsz":
                base = base[:-1]
            return base
    return token


def tokenize(text: str, *, keep_stopwords: bool = False, expand_compounds: bool = True) -> list[str]:
    """Lowercase, split into terms, stem, and optionally expand compound tokens.

    ``"Error BL-4011 occurred"`` -> ``["error", "bl-4011", "bl", "4011", "occur"]``
    """
    out: list[str] = []
    for match in _TOKEN_RE.finditer(text.lower()):
        tok = match.group(0)
        is_compound = not tok.isalnum()
        if is_compound:
            out.append(tok)
            if expand_compounds:
                for part in _PART_RE.findall(tok):
                    if keep_stopwords or part not in STOPWORDS:
                        out.append(stem(part))
            continue
        if not keep_stopwords and tok in STOPWORDS:
            continue
        out.append(stem(tok))
    return out


def content_terms(text: str) -> set[str]:
    """Distinct non-stopword, stemmed terms - used for overlap/similarity checks."""
    return set(tokenize(text, expand_compounds=False))


# --------------------------------------------------------------------------- #
# Sentence segmentation with character offsets
# --------------------------------------------------------------------------- #

_ABBREVIATIONS = frozenset(
    "e.g i.e etc vs mr mrs ms dr inc ltd co corp no fig sec approx dept est jr sr st".split()
)
_BOUNDARY_RE = re.compile(r"[.!?]+[\"')\]]*\s+(?=[\"'(\[]?[A-Z0-9`*])")
_LIST_ITEM_RE = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+")


@dataclass(frozen=True)
class Span:
    start: int
    end: int


def _split_line(text: str, offset: int) -> list[Span]:
    spans: list[Span] = []
    cursor = 0
    for m in _BOUNDARY_RE.finditer(text):
        end = m.start() + len(m.group(0).rstrip())
        prev_word = re.findall(r"[A-Za-z.]+$", text[cursor : m.start() + 1])
        if prev_word and prev_word[0].rstrip(".").lower() in _ABBREVIATIONS:
            continue
        piece = text[cursor:end]
        if piece.strip():
            lead = len(piece) - len(piece.lstrip())
            spans.append(Span(offset + cursor + lead, offset + end))
        cursor = m.end()
    tail = text[cursor:]
    if tail.strip():
        lead = len(tail) - len(tail.lstrip())
        spans.append(Span(offset + cursor + lead, offset + cursor + len(tail.rstrip())))
    return spans


def split_sentences(text: str, base_offset: int = 0) -> list[Span]:
    """Split ``text`` into sentence spans (absolute offsets = base_offset + local).

    Paragraph breaks, list items and table rows always end a sentence; within a
    line we split on terminal punctuation followed by a capital/digit, skipping
    common abbreviations.
    """
    spans: list[Span] = []
    pos = 0
    buffer_start: int | None = None
    buffer_end = 0
    lines = text.split("\n")

    def flush() -> None:
        nonlocal buffer_start
        if buffer_start is not None:
            segment = text[buffer_start:buffer_end]
            spans.extend(_split_line(segment, base_offset + buffer_start))
            buffer_start = None

    for line in lines:
        line_start, line_end = pos, pos + len(line)
        pos = line_end + 1
        stripped = line.strip()
        if not stripped or set(stripped) <= set("|-: "):
            flush()
            continue
        if _LIST_ITEM_RE.match(line) or stripped.startswith(("|", "#", ">")):
            flush()
            spans.extend(_split_line(line, base_offset + line_start))
            continue
        if buffer_start is None:
            buffer_start = line_start
        buffer_end = line_end
    flush()
    return spans


def clean_sentence(text: str) -> str:
    """Strip markdown list/table/quote decoration for display."""
    text = _LIST_ITEM_RE.sub("", text.strip())
    text = text.strip("|> ").replace(" | ", " — ")
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


# --------------------------------------------------------------------------- #
# Numeric facts
# --------------------------------------------------------------------------- #

_NUM_RE = re.compile(
    r"(?P<cur>[$€£])?\s?(?P<num>\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?:[\s-]?(?P<unit>%|[a-zA-Z]+))?"
)
_WORD_NUM_RE = re.compile(r"\b(" + "|".join(_NUMBER_WORDS) + r")\b\s+(?P<unit>[a-zA-Z]+)", re.I)

_UNIT_ALIASES = {
    "day": "day", "days": "day", "business": "day",
    "week": "week", "weeks": "week", "month": "month", "months": "month",
    "year": "year", "years": "year", "hour": "hour", "hours": "hour", "hrs": "hour", "h": "hour",
    "minute": "minute", "minutes": "minute", "min": "minute", "mins": "minute",
    "second": "second", "seconds": "second", "ms": "ms", "%": "%", "percent": "%",
    "gb": "gb", "mb": "mb", "tb": "tb", "characters": "char", "chars": "char",
    "attempts": "attempt", "requests": "request", "employees": "person", "people": "person",
}


@dataclass(frozen=True)
class Quantity:
    value: float
    unit: str  # normalized unit, "$" for currency, "" when unknown
    text: str

    @property
    def label(self) -> str:
        return self.text


def extract_quantities(text: str) -> list[Quantity]:
    """Pull ``(value, unit)`` facts out of a sentence.

    Dates and identifier-like numbers (e.g. inside ``BL-4011`` or ``2025-03-14``)
    are ignored because they describe *what*, not *how much*.
    """
    found: list[Quantity] = []
    for m in _NUM_RE.finditer(text):
        start = m.start("cur") if m.group("cur") else m.start("num")
        end = m.end()
        before = text[max(0, start - 1) : start]
        after = text[end : end + 1]
        if (before and before in "-/:") or (after and after in "-/:"):
            continue  # part of an identifier, date or time
        if before.isalpha():
            continue  # version strings like "v2" or codes like "E42"
        raw = m.group("num").replace(",", "")
        value = float(raw)
        if m.group("cur"):
            unit = "$"
        else:
            unit = _UNIT_ALIASES.get((m.group("unit") or "").lower(), "")
        if not unit and 1900 <= value <= 2100 and "." not in raw:
            continue  # a bare year
        if not unit and not m.group("cur"):
            continue  # unit-less numbers are too ambiguous to compare
        found.append(Quantity(value, unit, m.group(0).strip()))
    for m in _WORD_NUM_RE.finditer(text):
        unit = _UNIT_ALIASES.get(m.group("unit").lower(), "")
        if unit:
            found.append(Quantity(float(_NUMBER_WORDS[m.group(1).lower()]), unit, m.group(0).strip()))
    # Collapse "thirty (30) days" style duplicates.
    unique: dict[tuple[float, str], Quantity] = {}
    for q in found:
        unique.setdefault((q.value, q.unit), q)
    return list(unique.values())


# --------------------------------------------------------------------------- #
# Unit normalization, query expansion, and structured entity extraction
# --------------------------------------------------------------------------- #

_UNIT_CONVERSIONS: dict[str, tuple[str, float]] = {
    "ms": ("second", 0.001),
    "second": ("second", 1.0),
    "minute": ("second", 60.0),
    "hour": ("second", 3600.0),
    "day": ("second", 86400.0),
    "week": ("second", 604800.0),
    "mb": ("mb", 1.0),
    "gb": ("mb", 1024.0),
    "tb": ("mb", 1024.0 * 1024.0),
}


def normalize_quantity(q: Quantity) -> tuple[float, str]:
    """Convert compatible time/storage units to a canonical base unit."""
    conv = _UNIT_CONVERSIONS.get(q.unit)
    if not conv:
        return q.value, q.unit
    base_unit, factor = conv
    return q.value * factor, base_unit


_SYNONYM_GROUPS: tuple[tuple[str, ...], ...] = (
    ("outage", "downtime", "incident", "disruption", "sev-1"),
    ("uptime", "availability", "sla", "reliability"),
    ("acknowledge", "respond", "response", "triage"),
    ("expire", "expiration", "ttl", "lifetime", "invalid"),
    ("encrypt", "encryption", "cipher", "aes", "aes-256-gcm", "tls"),
    ("retry", "retries", "attempt", "attempts", "backoff"),
    ("limit", "maximum", "max", "cap", "quota", "threshold"),
    ("token", "jwt", "session", "credential", "auth", "authentication"),
    ("rebuild", "reindex", "resync", "desynchronization", "sync"),
    ("upload", "ingest", "ingestion", "import"),
)

_SYNONYM_MAP: dict[str, tuple[str, ...]] = {}
for _group in _SYNONYM_GROUPS:
    _stemmed = tuple(dict.fromkeys(stem(w) for w in _group))
    for _w in _group:
        _SYNONYM_MAP[stem(_w)] = _stemmed


def expand_query(query: str) -> str:
    """Append domain synonyms for query terms so paraphrased questions match."""
    tokens = tokenize(query, expand_compounds=False)
    extras: list[str] = []
    seen = set(tokens)
    for tok in tokens:
        for syn in _SYNONYM_MAP.get(tok, ()):
            if syn not in seen:
                seen.add(syn)
                extras.append(syn)
    return f"{query} {' '.join(extras)}" if extras else query


_ISO_DATE_RE = re.compile(r"\b\d{4}-\d{2}-\d{2}\b")
_CODE_ID_RE = re.compile(r"\b[A-Z]{2,6}-\d{2,6}\b")


def extract_entities(text: str) -> dict[str, list[str]]:
    """Extract structured dates, error/policy codes, and key figures."""
    dates = sorted(set(_ISO_DATE_RE.findall(text)))
    codes = sorted(set(_CODE_ID_RE.findall(text)))
    figures = list(dict.fromkeys(q.text for q in extract_quantities(text)))[:15]
    return {"dates": dates, "codes": codes, "figures": figures}

