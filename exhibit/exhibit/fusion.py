"""Rank fusion."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field


@dataclass
class FusedHit:
    index: int
    score: float
    ranks: dict[str, int | None] = field(default_factory=dict)  # 1-based rank per retriever
    raw: dict[str, float | None] = field(default_factory=dict)  # raw retriever scores
    contributions: dict[str, float] = field(default_factory=dict)  # RRF share per retriever


def reciprocal_rank_fusion(
    rankings: Mapping[str, Sequence[tuple[int, float]]],
    *,
    k: int = 60,
    weights: Mapping[str, float] | None = None,
) -> list[FusedHit]:
    """Reciprocal Rank Fusion (Cormack et al., 2009).

    ``score(d) = sum_r w_r / (k + rank_r(d))``. RRF only uses ranks, so it needs no
    score calibration between BM25 (unbounded) and cosine similarity ([-1, 1]).
    """
    weights = weights or {}
    hits: dict[int, FusedHit] = {}
    for name, ranking in rankings.items():
        w = weights.get(name, 1.0)
        for rank, (idx, raw) in enumerate(ranking, start=1):
            hit = hits.setdefault(idx, FusedHit(idx, 0.0, {n: None for n in rankings}, {n: None for n in rankings}))
            share = w / (k + rank)
            hit.score += share
            hit.ranks[name] = rank
            hit.raw[name] = raw
            hit.contributions[name] = share
    return sorted(hits.values(), key=lambda h: (-h.score, min(r or 10**9 for r in h.ranks.values()), h.index))
