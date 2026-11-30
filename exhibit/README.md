# DocuMind — Verifiable Document Intelligence & EvidenceTrace

**DocuMind** is a full-stack hybrid RAG and document intelligence platform built around **EvidenceTrace**—a transparent verification layer that shows *how* every answer was retrieved, *which* passages support each claim, and *where* source documents disagree.

It supports **PDF, DOCX, Markdown, and TXT** documents, runs **100% locally with zero paid API keys required**, and optionally integrates with Gemini or OpenAI-compatible LLMs via environment variables.

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        Next.js 15 + Tailwind UI                         │
│   Landing (/) · Workspace (/workspace): Research & Trace, Library       │
│   (Collections + Summary/Entities), Document Comparison, Analytics &    │
│   Live Evaluation Benchmark                                             │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ REST (/api/* rewrite)
┌───────────────────────────────────▼─────────────────────────────────────┐
│                          FastAPI Backend (exhibit/api.py)               │
│  Structured JSON Logging · Thread-Safe RLock · LRU Query Cache          │
│                                                                         │
│  1. Ingestion & Chunking (documents.py, chunking.py, text.py)           │
│     • PDF (pypdf), DOCX (stdlib XML), Markdown, TXT                     │
│     • Collections, auto-versioning, effective_date, heading offsets     │
│                                                                         │
│  2. Hybrid Retrieval + RRF (bm25.py, embeddings.py, fusion.py)          │
│     • Sparse: Okapi BM25 inverted index (preserves codes like BL-4011)  │
│     • Dense:  Hashed-LSA (SVD) or optional SentenceTransformers         │
│     • Query Expansion: Domain synonym expansion for paraphrased queries │
│     • Fusion: Reciprocal Rank Fusion with configurable weights          │
│                                                                         │
│  3. EvidenceTrace Grounding & Conflict Engine (grounding.py, engine.py) │
│     • Cross-unit numeric consistency (e.g., 5 minutes == 300 seconds)   │
│     • Claim tiers: Directly Supported / Weakly Supported / Contradicted │
│       / Insufficient Evidence (refuses to invent citations)             │
│     • Cross-document conflict detection + outdated/superseded flagging  │
│     • Document executive summaries + date/code/figure extraction        │
│                                                                         │
│  4. SQLite WAL Persistence & Telemetry (storage.py)                     │
│     • Indexed documents, chunks, and query_logs                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Measured Retrieval & Grounding Evaluation (`python -m eval.benchmark`)

Evaluated across 10 labeled test cases (exact error codes, paraphrased queries, cross-document numeric conflicts, and out-of-scope unanswerable questions):

| Configuration | Recall@3 | MRR@5 | Citation Accuracy | Hallucination Rate | Conflict Recall | Avg Latency |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| BM25 Only (Sparse) | 87.5% | 0.875 | 100.0% | 0.0% | 100.0% | 0.55 ms |
| Dense Only (LSA) | 87.5% | 0.875 | 100.0% | 0.0% | 100.0% | 1.21 ms |
| Hybrid RRF (Baseline) | 87.5% | 0.875 | 100.0% | 0.0% | 100.0% | 1.12 ms |
| **Hybrid RRF + Query Expansion** | **100.0%** | **1.000** | **100.0%** | **0.0%** | **100.0%** | **1.36 ms** |

## Database Architecture: SQLite WAL vs. PostgreSQL
- **Current Choice (SQLite in WAL mode):** Zero external infrastructure for single-node deployments and local evaluation, with `PRAGMA journal_mode = WAL`, `busy_timeout = 5000`, `RLock` index guards, and indexed `chunks(doc_id, ordinal)`, `documents(collection)`, and `query_logs(created_at DESC)`.
- **When to Migrate to PostgreSQL + `pgvector`:** When scaling beyond ~100k chunks, multiple horizontal backend replicas, or high concurrent write volume, migrating `storage.py` to PostgreSQL with `pgvector` (HNSW) and `tsvector` full-text search removes single-node write serialization and in-memory index rebuilds.

## Quick Start

### Option 1: Docker Compose
```bash
cd exhibit
docker compose up --build
# Frontend: http://localhost:3001 | Backend: http://localhost:8000
```

### Option 2: Local Development
```bash
# Terminal 1 — Backend
cd exhibit
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn exhibit.api:app --reload --port 8000

# Terminal 2 — Frontend
cd exhibit/web
npm install
npm run dev
```

### Run Tests & Evaluation Benchmark
```bash
# Backend unit/API tests + evaluation benchmark
cd exhibit && .venv/bin/pytest -v && .venv/bin/python -m eval.benchmark

# Frontend tests + production build
cd exhibit/web && npm test && npm run build
```
