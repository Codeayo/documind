"""Core DocuMind (Exhibit) orchestration engine.

Combines SQLite persistence, structure-aware chunking, hybrid BM25 + dense
retrieval with Reciprocal Rank Fusion, EvidenceTrace claim verification,
cross-document conflict detection, and document comparison.
"""

from __future__ import annotations

import re
import time
from dataclasses import asdict
from pathlib import Path

from . import llm
from .bm25 import BM25Index
from .chunking import Chunk, chunk_document
from .documents import Document, load_bytes
from .embeddings import DenseIndex
from .fusion import FusedHit, reciprocal_rank_fusion
from .grounding import (
    EvidenceSentence,
    detect_conflicts,
    support,
    topical_terms,
    weighted_jaccard,
    weighted_recall,
)
from .text import clean_sentence, content_terms, split_sentences

_CITATION_RE = re.compile(r"\[([A-Z])\]")
_LABELS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def _label_for(idx: int) -> str:
    if idx < len(_LABELS):
        return _LABELS[idx]
    return f"E{idx + 1}"


class DocuMindEngine:
    def __init__(self, db_path: str | Path = "data/documind.db") -> None:
        from .storage import Storage

        self.storage = Storage(db_path)
        self.docs: dict[str, Document] = {}
        self.chunks: list[Chunk] = []
        self.bm25 = BM25Index()
        self.dense = DenseIndex()
        self._reload_and_index()

    def _reload_and_index(self) -> None:
        self.docs, self.chunks = self.storage.load_all()
        texts = [c.index_text for c in self.chunks]
        self.bm25 = BM25Index().fit(texts)
        self.dense = DenseIndex().fit(texts)

    # ------------------------------------------------------------------ #
    # Document management
    # ------------------------------------------------------------------ #

    def ingest_bytes(self, data: bytes, filename: str) -> dict:
        if not data or not data.strip():
            raise ValueError("Uploaded file is empty.")
        doc = load_bytes(data, filename)
        if not doc.text.strip():
            raise ValueError("Document contains no readable text.")
        chunks = chunk_document(doc)
        if not chunks:
            raise ValueError("Document produced no indexable text chunks.")
        self.storage.save_document(doc, chunks)
        self._reload_and_index()
        return self._doc_summary(doc, len(chunks))

    def delete_document(self, doc_id: str) -> bool:
        deleted = self.storage.delete_document(doc_id)
        if deleted:
            self._reload_and_index()
        return deleted

    def list_documents(self) -> list[dict]:
        counts: dict[str, int] = {}
        for c in self.chunks:
            counts[c.doc_id] = counts.get(c.doc_id, 0) + 1
        return [self._doc_summary(d, counts.get(d.id, 0)) for d in self.docs.values()]

    def get_document(self, doc_id: str) -> dict | None:
        doc = self.docs.get(doc_id)
        if not doc:
            return None
        doc_chunks = [c for c in self.chunks if c.doc_id == doc_id]
        return {
            **self._doc_summary(doc, len(doc_chunks)),
            "text": doc.text,
            "page_offsets": doc.page_offsets,
            "chunks": [
                {
                    "id": c.id,
                    "ordinal": c.ordinal,
                    "heading": c.heading,
                    "start": c.start,
                    "end": c.end,
                    "page": doc.page_for(c.start) or 1,
                    "preview": c.preview(160),
                }
                for c in doc_chunks
            ],
        }

    def _doc_summary(self, doc: Document, chunk_count: int) -> dict:
        return {
            "id": doc.id,
            "title": doc.title,
            "filename": doc.filename,
            "effective_date": doc.effective_date,
            "page_count": max(1, len(doc.page_offsets)),
            "word_count": len(doc.text.split()),
            "chunk_count": chunk_count,
            "created_at": doc.created_at,
        }

    # ------------------------------------------------------------------ #
    # Hybrid Retrieval + EvidenceTrace Querying
    # ------------------------------------------------------------------ #

    def query(
        self,
        query_text: str,
        *,
        top_k: int = 6,
        bm25_weight: float = 1.0,
        dense_weight: float = 1.0,
        rrf_k: int = 60,
    ) -> dict:
        t0 = time.perf_counter()
        q = query_text.strip()
        if not q:
            raise ValueError("Query cannot be empty.")

        if not self.chunks:
            total_ms = (time.perf_counter() - t0) * 1000
            return {
                "query": q,
                "mode": "extractive",
                "model": None,
                "answer": "No documents are indexed yet. Upload Markdown, TXT, or PDF files to begin.",
                "verdict": "insufficient_evidence",
                "claims": [],
                "exhibits": [],
                "conflicts": [],
                "telemetry": {
                    "total_ms": round(total_ms, 2),
                    "retrieval_ms": 0.0,
                    "docs_searched": 0,
                    "chunks_retrieved": 0,
                    "bm25_weight": bm25_weight,
                    "dense_weight": dense_weight,
                    "rrf_k": rrf_k,
                    "embedder": self.dense.embedder.name,
                },
            }

        t_ret0 = time.perf_counter()
        pool = max(top_k * 4, 24)
        bm25_hits = self.bm25.search(q, k=pool) if bm25_weight > 0 else []
        dense_hits = self.dense.search(q, k=pool) if dense_weight > 0 else []
        fused: list[FusedHit] = reciprocal_rank_fusion(
            {"bm25": bm25_hits, "dense": dense_hits},
            k=rrf_k,
            weights={"bm25": bm25_weight, "dense": dense_weight},
        )[:top_k]
        retrieval_ms = (time.perf_counter() - t_ret0) * 1000

        exhibits: list[dict] = []
        exhibit_map: dict[str, dict] = {}
        chunk_by_label: dict[str, Chunk] = {}

        for i, hit in enumerate(fused):
            chunk = self.chunks[hit.index]
            doc = self.docs[chunk.doc_id]
            label = _label_for(i)
            b_rank = hit.ranks.get("bm25")
            d_rank = hit.ranks.get("dense")
            if b_rank is not None and d_rank is not None:
                primary = "both"
            elif b_rank is not None:
                primary = "bm25"
            else:
                primary = "dense"

            item = {
                "label": label,
                "chunk_id": chunk.id,
                "doc_id": doc.id,
                "doc_title": doc.title,
                "filename": doc.filename,
                "effective_date": doc.effective_date,
                "page": doc.page_for(chunk.start) or 1,
                "heading": chunk.heading,
                "start": chunk.start,
                "end": chunk.end,
                "text": chunk.text,
                "rrf_score": round(hit.score, 5),
                "bm25_rank": b_rank,
                "bm25_score": round(hit.raw["bm25"], 4) if hit.raw.get("bm25") is not None else None,
                "dense_rank": d_rank,
                "dense_score": round(hit.raw["dense"], 4) if hit.raw.get("dense") is not None else None,
                "bm25_contribution": round(hit.contributions.get("bm25", 0.0), 5),
                "dense_contribution": round(hit.contributions.get("dense", 0.0), 5),
                "primary_source": primary,
            }
            exhibits.append(item)
            exhibit_map[label] = item
            chunk_by_label[label] = chunk

        # Generate answer (LLM if configured, otherwise deterministic extractive)
        mode = "extractive"
        model_name: str | None = None
        answer_text = ""

        if llm.configured_provider() is not None:
            try:
                prompt = self._build_llm_prompt(q, exhibits)
                answer_text, model_name = llm.generate(prompt)
                mode = "llm"
            except llm.LLMError:
                answer_text = ""

        if not answer_text:
            answer_text = self._extractive_answer(q, exhibits, chunk_by_label)
            mode = "extractive"

        # EvidenceTrace: verify every claim in the answer against its cited exhibits
        claims, verdict = self._verify_answer(answer_text, exhibit_map)

        # Cross-document conflict detection across retrieved chunks
        ev_sentences: list[EvidenceSentence] = []
        for ex in exhibits:
            chunk = chunk_by_label[ex["label"]]
            doc = self.docs[chunk.doc_id]
            for span in chunk.sentences:
                ev_sentences.append(
                    EvidenceSentence(
                        text=clean_sentence(doc.text[span.start : span.end]),
                        doc_id=doc.id,
                        doc_title=doc.title,
                        start=span.start,
                        end=span.end,
                        effective_date=doc.effective_date,
                        chunk_index=chunk.ordinal,
                        heading=chunk.heading,
                    )
                )
        conflicts_raw = detect_conflicts(
            ev_sentences, self.bm25.term_idf, focus_terms=topical_terms(q)
        )
        conflicts = [
            {
                "topic": c.topic,
                "unit": c.unit,
                "a_values": c.a_values,
                "b_values": c.b_values,
                "similarity": c.similarity,
                "newer": c.newer,
                "resolution": c.resolution,
                "a": {
                    "doc_id": c.a.doc_id,
                    "doc_title": c.a.doc_title,
                    "effective_date": c.a.effective_date,
                    "page": self.docs[c.a.doc_id].page_for(c.a.start) or 1,
                    "start": c.a.start,
                    "end": c.a.end,
                    "text": c.a.text,
                },
                "b": {
                    "doc_id": c.b.doc_id,
                    "doc_title": c.b.doc_title,
                    "effective_date": c.b.effective_date,
                    "page": self.docs[c.b.doc_id].page_for(c.b.start) or 1,
                    "start": c.b.start,
                    "end": c.b.end,
                    "text": c.b.text,
                },
            }
            for c in conflicts_raw
        ]

        total_ms = (time.perf_counter() - t0) * 1000
        self.storage.log_query(
            query=q,
            mode=mode,
            total_ms=total_ms,
            retrieval_ms=retrieval_ms,
            docs_searched=len(self.docs),
            chunks_retrieved=len(exhibits),
            verdict=verdict,
            bm25_weight=bm25_weight,
            dense_weight=dense_weight,
        )

        return {
            "query": q,
            "mode": mode,
            "model": model_name,
            "answer": answer_text,
            "verdict": verdict,
            "claims": claims,
            "exhibits": exhibits,
            "conflicts": conflicts,
            "telemetry": {
                "total_ms": round(total_ms, 2),
                "retrieval_ms": round(retrieval_ms, 2),
                "docs_searched": len(self.docs),
                "chunks_retrieved": len(exhibits),
                "bm25_weight": bm25_weight,
                "dense_weight": dense_weight,
                "rrf_k": rrf_k,
                "embedder": self.dense.embedder.name,
            },
        }

    def _build_llm_prompt(self, query: str, exhibits: list[dict]) -> str:
        blocks = []
        for ex in exhibits:
            head = f" ({ex['heading']})" if ex["heading"] else ""
            blocks.append(
                f"Exhibit [{ex['label']}] — {ex['doc_title']}, page {ex['page']}{head}:\n{ex['text']}"
            )
        return f"Question: {query}\n\n" + "\n\n".join(blocks)

    def _extractive_answer(
        self, query: str, exhibits: list[dict], chunk_by_label: dict[str, Chunk]
    ) -> str:
        q_terms = content_terms(query)
        candidates: list[tuple[float, str, str]] = []
        seen: set[str] = set()
        for ex in exhibits:
            label = ex["label"]
            chunk = chunk_by_label[label]
            doc = self.docs[chunk.doc_id]
            for span in chunk.sentences:
                sent = clean_sentence(doc.text[span.start : span.end])
                if len(sent) < 12 or sent in seen:
                    continue
                seen.add(sent)
                s_terms = content_terms(sent) | content_terms(chunk.heading)
                recall = weighted_recall(q_terms, s_terms, self.bm25.term_idf)
                # Combine query-term recall with the chunk's RRF rank signal.
                score = recall * 0.8 + min(ex["rrf_score"] * 6.0, 0.2)
                if recall > 0:
                    candidates.append((score, sent, label))

        candidates.sort(key=lambda item: -item[0])
        if not candidates or candidates[0][0] < 0.22:
            return "INSUFFICIENT_EVIDENCE"

        chosen = candidates[:3]
        lines = []
        for _, sent, label in chosen:
            if not sent.endswith((".", "!", "?")):
                sent += "."
            lines.append(f"{sent} [{label}]")
        return " ".join(lines)

    def _verify_answer(self, answer: str, exhibit_map: dict[str, dict]) -> tuple[list[dict], str]:
        if answer.strip() == "INSUFFICIENT_EVIDENCE":
            return [], "insufficient_evidence"

        claims: list[dict] = []
        for span in split_sentences(answer):
            raw_sent = answer[span.start : span.end].strip()
            if not raw_sent:
                continue
            cited_labels = list(dict.fromkeys(_CITATION_RE.findall(raw_sent)))
            claim_body = _CITATION_RE.sub("", raw_sent).strip()
            if not cited_labels:
                claims.append(
                    {
                        "text": raw_sent,
                        "citations": [],
                        "tier": "insufficient_evidence",
                        "relation": "unrelated",
                        "support_score": 0.0,
                        "coverage": 0.0,
                        "matched_numbers": [],
                        "mismatched_numbers": [],
                        "reason": "Claim has no source citation.",
                    }
                )
                continue

            valid_exhibits = [exhibit_map[lbl] for lbl in cited_labels if lbl in exhibit_map]
            if not valid_exhibits:
                claims.append(
                    {
                        "text": raw_sent,
                        "citations": cited_labels,
                        "tier": "insufficient_evidence",
                        "relation": "unrelated",
                        "support_score": 0.0,
                        "coverage": 0.0,
                        "matched_numbers": [],
                        "mismatched_numbers": [],
                        "reason": "Citation references an unknown exhibit.",
                    }
                )
                continue

            combined_ev = "\n".join(ex["text"] for ex in valid_exhibits)
            combined_ctx = " ".join(
                f"{ex['doc_title']} {ex['heading']}" for ex in valid_exhibits
            )
            sup = support(claim_body, combined_ev, self.bm25.term_idf, context=combined_ctx)
            if sup.relation == "contradicts":
                tier = "contradicted"
                reason = f"Numeric mismatch against cited evidence: {sup.numeric.mismatched}."
            elif sup.relation == "supports":
                tier = "directly_supported"
                reason = "Key terms and figures are directly backed by the cited exhibit(s)."
            elif sup.relation == "related":
                tier = "weakly_supported"
                reason = "Partial lexical overlap with cited exhibit(s); inspect source before relying on it."
            else:
                tier = "insufficient_evidence"
                reason = "Low lexical/numeric grounding in the cited exhibit(s)."

            claims.append(
                {
                    "text": raw_sent,
                    "citations": [ex["label"] for ex in valid_exhibits],
                    "tier": tier,
                    "relation": sup.relation,
                    "support_score": sup.score,
                    "coverage": sup.coverage,
                    "matched_numbers": sup.numeric.matched,
                    "mismatched_numbers": [list(pair) for pair in sup.numeric.mismatched],
                    "reason": reason,
                }
            )

        if not claims:
            return [], "insufficient_evidence"
        tiers = {c["tier"] for c in claims}
        if tiers == {"directly_supported"}:
            verdict = "grounded"
        elif "directly_supported" in tiers or "weakly_supported" in tiers:
            verdict = "partial"
        else:
            verdict = "insufficient_evidence"
        return claims, verdict

    # ------------------------------------------------------------------ #
    # Document Comparison
    # ------------------------------------------------------------------ #

    def compare_documents(self, doc_id_a: str, doc_id_b: str) -> dict:
        if doc_id_a == doc_id_b:
            raise ValueError("Select two different documents to compare.")
        doc_a = self.docs.get(doc_id_a)
        doc_b = self.docs.get(doc_id_b)
        if not doc_a or not doc_b:
            raise ValueError("One or both documents were not found.")

        def extract_doc_sentences(doc: Document) -> list[tuple[EvidenceSentence, set[str]]]:
            out: list[tuple[EvidenceSentence, set[str]]] = []
            seen: set[str] = set()
            for chunk in self.chunks:
                if chunk.doc_id != doc.id:
                    continue
                for span in chunk.sentences:
                    txt = clean_sentence(doc.text[span.start : span.end])
                    if len(txt) < 15 or txt in seen:
                        continue
                    seen.add(txt)
                    ev = EvidenceSentence(
                        text=txt,
                        doc_id=doc.id,
                        doc_title=doc.title,
                        start=span.start,
                        end=span.end,
                        effective_date=doc.effective_date,
                        chunk_index=chunk.ordinal,
                        heading=chunk.heading,
                    )
                    out.append((ev, topical_terms(txt) | topical_terms(chunk.heading)))
            return out

        sents_a = extract_doc_sentences(doc_a)
        sents_b = extract_doc_sentences(doc_b)
        idf = self.bm25.term_idf

        conflicts_raw = detect_conflicts([s for s, _ in sents_a] + [s for s, _ in sents_b], idf)
        conflict_keys = {(c.a.doc_id, c.a.start) for c in conflicts_raw} | {
            (c.b.doc_id, c.b.start) for c in conflicts_raw
        }

        similarities: list[dict] = []
        used_b: set[int] = set()
        max_sim_a: dict[int, float] = {}
        max_sim_b: dict[int, float] = {}

        for i, (sa, ta) in enumerate(sents_a):
            best_j = -1
            best_sim = 0.0
            for j, (sb, tb) in enumerate(sents_b):
                sim = weighted_jaccard(ta, tb, idf)
                max_sim_b[j] = max(max_sim_b.get(j, 0.0), sim)
                if sim > best_sim:
                    best_sim = sim
                    best_j = j
            max_sim_a[i] = best_sim
            if (
                best_j >= 0
                and best_sim >= 0.42
                and best_j not in used_b
                and (sa.doc_id, sa.start) not in conflict_keys
                and (sents_b[best_j][0].doc_id, sents_b[best_j][0].start) not in conflict_keys
            ):
                used_b.add(best_j)
                sb = sents_b[best_j][0]
                similarities.append(
                    {
                        "similarity": round(best_sim, 3),
                        "a": self._ev_dict(sa),
                        "b": self._ev_dict(sb),
                    }
                )

        similarities.sort(key=lambda x: -x["similarity"])

        unique_a = [
            self._ev_dict(sa)
            for i, (sa, ta) in enumerate(sents_a)
            if max_sim_a.get(i, 0.0) < 0.25 and (sa.doc_id, sa.start) not in conflict_keys
        ][:8]
        unique_b = [
            self._ev_dict(sb)
            for j, (sb, tb) in enumerate(sents_b)
            if max_sim_b.get(j, 0.0) < 0.25 and (sb.doc_id, sb.start) not in conflict_keys
        ][:8]

        conflicts = [
            {
                "topic": c.topic,
                "unit": c.unit,
                "a_values": c.a_values,
                "b_values": c.b_values,
                "similarity": c.similarity,
                "newer": c.newer,
                "resolution": c.resolution,
                "a": self._ev_dict(c.a),
                "b": self._ev_dict(c.b),
            }
            for c in conflicts_raw
        ]

        return {
            "doc_a": self._doc_summary(doc_a, sum(1 for c in self.chunks if c.doc_id == doc_a.id)),
            "doc_b": self._doc_summary(doc_b, sum(1 for c in self.chunks if c.doc_id == doc_b.id)),
            "similarities": similarities[:10],
            "conflicts": conflicts,
            "unique_to_a": unique_a,
            "unique_to_b": unique_b,
        }

    def _ev_dict(self, ev: EvidenceSentence) -> dict:
        doc = self.docs[ev.doc_id]
        return {
            "doc_id": ev.doc_id,
            "doc_title": ev.doc_title,
            "heading": ev.heading,
            "page": doc.page_for(ev.start) or 1,
            "start": ev.start,
            "end": ev.end,
            "text": ev.text,
            "effective_date": ev.effective_date,
        }

    # ------------------------------------------------------------------ #
    # Analytics
    # ------------------------------------------------------------------ #

    def get_analytics(self) -> dict:
        stats = self.storage.get_analytics()
        return {
            "corpus": {
                "documents": len(self.docs),
                "chunks": len(self.chunks),
                "vocabulary_size": len(self.bm25.idf),
                "embedder": self.dense.embedder.name,
                "llm_configured": llm.configured_provider() is not None,
            },
            **stats,
        }
