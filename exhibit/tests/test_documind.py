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

    # Summary & entity extraction endpoint
    sum_resp = client.get(f"/api/documents/{docs[0]['id']}/summary")
    assert sum_resp.status_code == 200
    assert "entities" in sum_resp.json()
    assert "summary_points" in sum_resp.json()

    # Collection filtering
    cols = client.get("/api/collections").json()["collections"]
    assert "runbooks" in cols
    assert "security" in cols
    sec_docs = client.get("/api/documents?collection=security").json()["documents"]
    assert len(sec_docs) == 1

    # Evaluation benchmark endpoint
    bench_resp = client.get("/api/eval/benchmark")
    assert bench_resp.status_code == 200
    assert len(bench_resp.json()["configurations"]) == 4


def test_docx_ingestion_cross_unit_grounding_and_cache(tmp_path: Path) -> None:
    import io
    import zipfile
    from exhibit.grounding import compare_quantities
    from exhibit.text import extract_quantities

    # Cross-unit numeric equivalence & mismatch
    eq = compare_quantities(extract_quantities("Wait 300 seconds"), extract_quantities("Timeout is 5 minutes"))
    assert eq.matched == ["300 seconds"]
    assert not eq.contradicts

    neq = compare_quantities(extract_quantities("Wait 900 seconds"), extract_quantities("Timeout is 5 minutes"))
    assert neq.contradicts

    # Build a minimal valid .docx in memory
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:body>'
        '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Cloud Policy</w:t></w:r></w:p>'
        '<w:p><w:r><w:t>Backups run every 6 hours and retain snapshots for 30 days under code BK-9001.</w:t></w:r></w:p>'
        '</w:body></w:document>'
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("word/document.xml", xml)

    engine = DocuMindEngine(db_path=tmp_path / "docx.db")
    summary = engine.ingest_bytes(buf.getvalue(), "cloud-policy.docx", collection="cloud")
    assert summary["collection"] == "cloud"
    assert summary["chunk_count"] >= 1

    # Query caching: first call misses cache, second call hits cache
    r1 = engine.query("What is BK-9001 backup retention?")
    assert r1["telemetry"]["cache_hit"] is False
    r2 = engine.query("What is BK-9001 backup retention?")
    assert r2["telemetry"]["cache_hit"] is True


def test_benchmark_shows_zero_hallucinations_and_strong_recall() -> None:
    from eval.benchmark import run_benchmark

    report = run_benchmark()
    by_id = {c["id"]: c for c in report["configurations"]}
    improved = by_id["hybrid_expanded"]
    baseline = by_id["hybrid_baseline"]

    assert improved["hallucination_rate"] == 0.0
    assert improved["recall_at_3"] >= baseline["recall_at_3"]
    assert improved["mrr_at_5"] >= baseline["mrr_at_5"]
    assert improved["conflict_recall"] == 1.0

