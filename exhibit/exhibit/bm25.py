"""Okapi BM25, implemented from scratch over an inverted index."""

from __future__ import annotations

import math
from collections import Counter, defaultdict
from collections.abc import Sequence

from .text import tokenize


class BM25Index:
    """Sparse lexical retriever.

    Good at what dense retrievers are bad at: exact identifiers ("BCN-2040"),
    rare proper nouns, and numbers. Uses the Lucene-style non-negative IDF.
    """

    def __init__(self, k1: float = 1.4, b: float = 0.72) -> None:
        self.k1 = k1
        self.b = b
        self.postings: dict[str, list[tuple[int, int]]] = {}
        self.doc_len: list[int] = []
        self.avgdl = 0.0
        self.idf: dict[str, float] = {}

    @property
    def size(self) -> int:
        return len(self.doc_len)

    def fit(self, texts: Sequence[str]) -> BM25Index:
        postings: dict[str, list[tuple[int, int]]] = defaultdict(list)
        self.doc_len = []
        for i, text in enumerate(texts):
            tf = Counter(tokenize(text))
            self.doc_len.append(sum(tf.values()))
            for term, count in tf.items():
                postings[term].append((i, count))
        self.postings = dict(postings)
        n = len(self.doc_len)
        self.avgdl = (sum(self.doc_len) / n) if n else 0.0
        self.idf = {
            term: math.log(1 + (n - len(plist) + 0.5) / (len(plist) + 0.5))
            for term, plist in self.postings.items()
        }
        return self

    def term_idf(self, term: str) -> float:
        """IDF for a (tokenized) term; unseen terms get the maximum IDF."""
        if term in self.idf:
            return self.idf[term]
        n = self.size
        return math.log(1 + (n + 0.5) / 0.5) if n else 0.0

    def scores(self, query: str) -> dict[int, float]:
        if not self.doc_len:
            return {}
        out: dict[int, float] = defaultdict(float)
        for term, qtf in Counter(tokenize(query)).items():
            plist = self.postings.get(term)
            if not plist:
                continue
            idf = self.idf[term]
            for doc, tf in plist:
                norm = self.k1 * (1 - self.b + self.b * self.doc_len[doc] / self.avgdl)
                out[doc] += idf * (tf * (self.k1 + 1)) / (tf + norm) * (1 + 0.25 * (qtf - 1))
        return dict(out)

    def search(self, query: str, k: int = 50) -> list[tuple[int, float]]:
        ranked = sorted(self.scores(query).items(), key=lambda kv: (-kv[1], kv[0]))
        return ranked[:k]
