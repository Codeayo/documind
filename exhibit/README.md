# DocuMind — Verifiable Document Intelligence & EvidenceTrace

**DocuMind** is a full-stack hybrid RAG and document intelligence platform built around **EvidenceTrace**—a transparent verification layer that shows *how* every answer was retrieved, *which* passages support each claim, and *where* source documents disagree.

Unlike generic "chat with your PDF" wrappers, DocuMind runs **100% locally with zero paid API keys required** (using Okapi BM25 + Hashed-LSA dense vectors + extractive claim composition), while optionally supporting Gemini or OpenAI-compatible LLMs via environment variables.

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        Next.js 15 + Tailwind UI                         │
│   Landing (/) · Workspace (/workspace): Research, Library, Compare,     │
│   EvidenceTrace Span Highlighter, Developer Transparency Dashboard      │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ REST (/api/* rewrite)
┌───────────────────────────────────▼─────────────────────────────────────┐
│                          FastAPI Backend (exhibit/api.py)               │
│                                                                         │
│  1. Ingestion & Chunking (documents.py, chunking.py)                    │
│     • PDF / Markdown / TXT parsing + front-matter effective_date        │
│     • Structure-aware section & whole-sentence chunking with offsets    │
│                                                                         │
│  2. Hybrid Retrieval + RRF (bm25.py, embeddings.py, fusion.py)          │
│     • Sparse: Okapi BM25 inverted index (preserves IDs like BL-4011)    │
│     • Dense:  Hashed-LSA (SVD) or optional SentenceTransformers         │
│     • Fusion: Reciprocal Rank Fusion (configurable BM25/Dense weights)  │
│                                                                         │
│  3. EvidenceTrace Grounding & Conflict Engine (grounding.py, engine.py) │
│     • Per-claim lexical coverage + numeric/unit consistency check       │
│     • Confidence tiers: Directly Supported / Weakly Supported /         │
│       Contradicted / Insufficient Evidence (refuses to invent cites)    │
│     • Cross-document conflict detection + date-based resolution         │
│                                                                         │
│  4. SQLite Persistence & Telemetry (storage.py)                         │
│     • Documents, chunks, sentence spans, and query latency logs         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Retrieval & Verification Pipeline

1. **Structure-Aware Chunking**: Splits documents along Markdown headings and whole-sentence boundaries, recording exact character offsets `(start, end)` and PDF page numbers so the UI can highlight the original passage in context.
2. **Hybrid Retrieval**:
   - **BM25** handles exact tokens, error codes (`ERR-5082`, `BL-4011`), and domain identifiers.
   - **Dense Vectors** (`HashedLSAEmbedder` offline via word/bigram/char n-gram SVD, or `SentenceTransformerEmbedder`) handle semantic phrasing and typos.
   - **Reciprocal Rank Fusion (RRF)** merges both rankings with `score(d) = sum_r w_r / (k + rank_r(d))`.
3. **EvidenceTrace Verification**: Every sentence in an answer is verified against its cited exhibits `[A]`, `[B]` using IDF-weighted term coverage and extracted `(value, unit)` quantity checks. Claims without sufficient backing are explicitly flagged.
4. **Document Comparison**: Compares any two uploaded documents sentence-by-sentence to surface aligned statements, conflicting figures (with newer `effective_date` resolution), and unique findings.

## Local Setup & Running

### 1. Start the FastAPI Backend
```bash
cd exhibit
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn exhibit.api:app --reload --port 8000
```

### 2. Start the Next.js Frontend
```bash
cd exhibit/web
npm install
npm run dev
# Open http://localhost:3001
```

### 3. Run Tests
```bash
# Backend (pytest)
cd exhibit && .venv/bin/pytest -v

# Frontend (node test + production build)
cd exhibit/web && npm test && npm run build
```

## Environment Variables (Optional)

Copy `exhibit/.env.example` to `exhibit/.env` if you want to enable LLM synthesis (`GEMINI_API_KEY` or `OPENAI_API_KEY`) or switch to `EXHIBIT_EMBEDDER=sentence-transformers`. Never commit `.env` files.
