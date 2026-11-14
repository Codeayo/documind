"""Dense embedders.

Default: ``HashedLSAEmbedder`` - a fully offline dense retriever. Text is mapped
to a hashed feature space (stemmed words, word bigrams and character n-grams),
TF-IDF weighted, then compressed with a truncated SVD (Latent Semantic
Analysis). The low-rank projection captures co-occurrence ("semantic")
structure, and the character n-grams make it robust to typos and morphology -
both complementary to BM25.

Optional: ``SentenceTransformerEmbedder`` (``pip install sentence-transformers``)
for neural embeddings. Select it with ``EXHIBIT_EMBEDDER=sentence-transformers``.
"""

from __future__ import annotations

import os
import zlib
from collections.abc import Sequence
from typing import Protocol

import numpy as np

from .text import tokenize


class Embedder(Protocol):
    name: str

    def fit(self, texts: Sequence[str]) -> None: ...
    def encode(self, texts: Sequence[str]) -> np.ndarray: ...


def _h(feature: str, dim: int) -> int:
    return zlib.crc32(feature.encode("utf-8")) % dim


def _l2_normalize(m: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(m, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    return m / norms


class HashedLSAEmbedder:
    name = "hashed-lsa"

    def __init__(self, dim: int = 4096, rank: int = 96, char_ngrams: tuple[int, ...] = (3, 4, 5)) -> None:
        self.dim = dim
        self.max_rank = rank
        self.char_ngrams = char_ngrams
        self.idf = np.ones(dim, dtype=np.float32)
        self.components: np.ndarray | None = None  # (rank, dim)
        self.weights = {"word": 1.0, "bigram": 0.6, "char": 0.35}

    # -- featurization -----------------------------------------------------
    def _features(self, text: str) -> np.ndarray:
        vec = np.zeros(self.dim, dtype=np.float32)
        words = tokenize(text, expand_compounds=True)
        groups: dict[str, dict[int, float]] = {"word": {}, "bigram": {}, "char": {}}
        for w in words:
            idx = _h("w:" + w, self.dim)
            groups["word"][idx] = groups["word"].get(idx, 0) + 1
            if w.isalpha() and len(w) > 3:
                padded = f"<{w}>"
                for n in self.char_ngrams:
                    for i in range(len(padded) - n + 1):
                        cidx = _h("c:" + padded[i : i + n], self.dim)
                        groups["char"][cidx] = groups["char"].get(cidx, 0) + 1
        for a, b in zip(words, words[1:]):
            idx = _h(f"b:{a}_{b}", self.dim)
            groups["bigram"][idx] = groups["bigram"].get(idx, 0) + 1
        for name, counts in groups.items():
            if not counts:
                continue
            idx = np.fromiter(counts.keys(), dtype=np.int64)
            tf = 1 + np.log(np.fromiter(counts.values(), dtype=np.float32))  # sublinear tf
            part = np.zeros(self.dim, dtype=np.float32)
            np.add.at(part, idx, tf)
            norm = np.linalg.norm(part)
            if norm:
                vec += self.weights[name] * part / norm
        return vec

    def _matrix(self, texts: Sequence[str]) -> np.ndarray:
        if not texts:
            return np.zeros((0, self.dim), dtype=np.float32)
        return np.vstack([self._features(t) for t in texts])

    # -- training / encoding ----------------------------------------------
    def fit(self, texts: Sequence[str]) -> None:
        x = self._matrix(texts)
        n = x.shape[0]
        if n == 0:
            self.components = None
            return
        df = (x > 0).sum(axis=0)
        self.idf = (np.log((1 + n) / (1 + df)) + 1).astype(np.float32)
        x = _l2_normalize(x * self.idf)
        rank = max(1, min(self.max_rank, n - 1, int(n * 0.6)))
        # Thin SVD; for very large corpora a randomized SVD would be swapped in.
        _, _, vt = np.linalg.svd(x, full_matrices=False)
        self.components = vt[:rank].astype(np.float32)

    def encode(self, texts: Sequence[str]) -> np.ndarray:
        x = _l2_normalize(self._matrix(texts) * self.idf)
        if self.components is None:
            return x
        return _l2_normalize(x @ self.components.T)


class SentenceTransformerEmbedder:  # pragma: no cover - optional heavy dependency
    def __init__(self, model: str = "sentence-transformers/all-MiniLM-L6-v2") -> None:
        from sentence_transformers import SentenceTransformer

        self.model = SentenceTransformer(model)
        self.name = f"st:{model.split('/')[-1]}"

    def fit(self, texts: Sequence[str]) -> None:
        return None  # pretrained; nothing to fit

    def encode(self, texts: Sequence[str]) -> np.ndarray:
        return np.asarray(self.model.encode(list(texts), normalize_embeddings=True), dtype=np.float32)


def make_embedder(kind: str | None = None) -> Embedder:
    kind = (kind or os.getenv("EXHIBIT_EMBEDDER", "hashed-lsa")).lower()
    if kind in ("sentence-transformers", "st"):
        return SentenceTransformerEmbedder(os.getenv("EXHIBIT_ST_MODEL", "sentence-transformers/all-MiniLM-L6-v2"))
    return HashedLSAEmbedder()


class DenseIndex:
    def __init__(self, embedder: Embedder | None = None) -> None:
        self.embedder = embedder or make_embedder()
        self.vectors = np.zeros((0, 1), dtype=np.float32)

    def fit(self, texts: Sequence[str]) -> DenseIndex:
        self.embedder.fit(texts)
        self.vectors = self.embedder.encode(texts) if texts else np.zeros((0, 1), dtype=np.float32)
        return self

    def similarities(self, query: str) -> np.ndarray:
        if self.vectors.shape[0] == 0:
            return np.zeros(0, dtype=np.float32)
        q = self.embedder.encode([query])[0]
        return self.vectors @ q

    def search(self, query: str, k: int = 50) -> list[tuple[int, float]]:
        sims = self.similarities(query)
        if sims.size == 0:
            return []
        k = min(k, sims.size)
        top = np.argpartition(-sims, k - 1)[:k]
        top = top[np.argsort(-sims[top], kind="stable")]
        return [(int(i), float(sims[i])) for i in top]
