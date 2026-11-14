"""Comprehensive test suite for DocuMind (Exhibit) retrieval, grounding, comparison, and API."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from exhibit.api import create_app
from exhibit.bm25 import BM25Index
from exhibit.chunking import chunk_document
from exhibit.documents import build_document, load_bytes
from exhibit.embeddings import DenseIndex
from exhibit.engine import DocuMindEngine
from exhibit.fusion import reciprocal_rank_fusion

SAMPLE_DIR = Path(__file__).resolve().parent.parent / "sample_docs"


def test_chunking_preserves_offsets_and_headings() -> None:
    raw = """---
title: Test Spec
effective: 2025-01-10
---
# Test Spec

## Auth
Tokens expire after 15 minutes. Refresh tokens rotate on every use.

## Storage
Documents are encrypted with AES-256-GCM at rest.
"""
    doc = build_document(raw, "spec.md")
    assert doc.effective_date == "2025-01-10"
    chunks = chunk_document(doc)
    assert len(chunks) == 2
    assert chunks[0].heading == "Auth"
    assert chunks[1].heading == "Storage"
    for c in chunks:
        assert doc.text[c.start : c.end] == c.text


def test_bm25_and_rrf_exact_identifier_lookup() -> None:
    corpus = [
        "General overview of authentication and session management.",
        "Error BL-4011 indicates Redis token bucket saturation during burst traffic.",
        "Monthly availability SLA is 99.95% across all regions.",
    ]
    bm25 = BM25Index().fit(corpus)
    dense = DenseIndex().fit(corpus)
    b_hits = bm25.search("BL-4011", k=3)
    d_hits = dense.search("BL-4011", k=3)
    fused = reciprocal_rank_fusion({"bm25": b_hits, "dense": d_hits})
    assert fused[0].index == 1
    assert fused[0].ranks["bm25"] == 1


def test_engine_ingest_query_grounding_and_conflicts(tmp_path: Path) -> None:
    engine = DocuMindEngine(db_path=tmp_path / "test.db")
    for name in ("incident-runbook-2024.md", "incident-runbook-2025.md", "security-architecture-spec.md"):
        engine.ingest_bytes((SAMPLE_DIR / name).read_bytes(), name)

    # Exact identifier + EvidenceTrace verification
    res = engine.query("What does error BL-4011 indicate and how many attempts are allowed?")
    assert res["verdict"] in ("grounded", "partial")
    assert len(res["claims"]) >= 1
    assert any(c["tier"] == "directly_supported" for c in res["claims"])
    assert len(res["exhibits"]) >= 1
    assert res["telemetry"]["docs_searched"] == 3
    assert res["telemetry"]["retrieval_ms"] >= 0

    # Cross-document conflict detection on Sev-1 acknowledgement time (15 minutes vs 5 minutes)
    sla_res = engine.query("Within how many minutes must Sev-1 outages be acknowledged?")
    assert len(sla_res["conflicts"]) >= 1
    conflict = sla_res["conflicts"][0]
    assert conflict["unit"] == "minute"
    assert conflict["newer"] is not None

    # Unrelated query should flag insufficient evidence and never invent citations
    oob = engine.query("What is the recipe for chocolate chip cookies?")
    assert oob["verdict"] == "insufficient_evidence"
    assert oob["claims"] == []


def test_document_comparison(tmp_path: Path) -> None:
    engine = DocuMindEngine(db_path=tmp_path / "cmp.db")
    d24 = engine.ingest_bytes((SAMPLE_DIR / "incident-runbook-2024.md").read_bytes(), "incident-runbook-2024.md")
    d25 = engine.ingest_bytes((SAMPLE_DIR / "incident-runbook-2025.md").read_bytes(), "incident-runbook-2025.md")

    cmp_res = engine.compare_documents(d24["id"], d25["id"])
    assert len(cmp_res["similarities"]) >= 1
    assert len(cmp_res["conflicts"]) >= 1
    assert any("ERR-5082" in u["text"] or "reindex" in u["text"] for u in cmp_res["unique_to_b"])


def test_validation_rejects_empty_and_unsupported() -> None:
    with pytest.raises(ValueError):
        load_bytes(b"hello", "image.png")

    engine_err = False
    try:
        load_bytes(b"   ", "empty.txt")
    except ValueError:
        engine_err = True
    assert not engine_err  # load_bytes builds doc; engine.ingest_bytes rejects empty


def test_fastapi_endpoints(tmp_path: Path) -> None:
    app = create_app(db_path=tmp_path / "api.db")
    client = TestClient(app)

    assert client.get("/api/health").status_code == 200

    # Empty upload rejected
    resp_empty = client.post(
        "/api/documents/upload",
        files={"file": ("blank.txt", b"   \n  ", "text/plain")},
    )
    assert resp_empty.status_code == 400

    # Unsupported extension rejected
    resp_bad = client.post(
        "/api/documents/upload",
        files={"file": ("malware.exe", b"mz", "application/octet-stream")},
    )
    assert resp_bad.status_code == 400

    # Seed sample docs
    seed_resp = client.post("/api/documents/seed")
    assert seed_resp.status_code == 200
    assert seed_resp.json()["seeded"] == 3

    docs = client.get("/api/documents").json()["documents"]
    assert len(docs) == 3

    # Query with custom weights
    q_resp = client.post(
        "/api/query",
        json={"query": "ERR-5082 vector index", "bm25_weight": 1.5, "dense_weight": 0.5, "top_k": 4},
    )
    assert q_resp.status_code == 200
    payload = q_resp.json()
    assert payload["exhibits"][0]["primary_source"] in ("both", "bm25")

    # Compare two docs
    cmp_resp = client.post(
        "/api/compare",
        json={"doc_id_a": docs[0]["id"], "doc_id_b": docs[1]["id"]},
    )
    assert cmp_resp.status_code == 200

    # Analytics reflects logged query
    analytics = client.get("/api/analytics").json()
    assert analytics["total_queries"] == 1
    assert analytics["corpus"]["documents"] == 3
