"""FastAPI application for DocuMind (Exhibit)."""

from __future__ import annotations

import json
import logging
import os
import time
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .documents import SUPPORTED_SUFFIXES
from .engine import DocuMindEngine

logger = logging.getLogger("documind.api")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(message)s")

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB
_SAMPLE_DIR = Path(__file__).resolve().parent.parent / "sample_docs"


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    top_k: int = Field(6, ge=1, le=20)
    bm25_weight: float = Field(1.0, ge=0.0, le=5.0)
    dense_weight: float = Field(1.0, ge=0.0, le=5.0)
    rrf_k: int = Field(60, ge=1, le=200)
    collection: str | None = None
    doc_ids: list[str] | None = None
    use_expansion: bool = True


class CompareRequest(BaseModel):
    doc_id_a: str = Field(..., min_length=1)
    doc_id_b: str = Field(..., min_length=1)


def create_app(db_path: str | Path | None = None) -> FastAPI:
    resolved_db = db_path or os.getenv("DOCUMIND_DB_PATH", str(Path(__file__).resolve().parent.parent / "data" / "documind.db"))
    engine = DocuMindEngine(db_path=resolved_db)

    app = FastAPI(
        title="DocuMind EvidenceTrace API",
        version="1.0.0",
        description="Hybrid BM25 + Dense Vector RAG with EvidenceTrace claim verification and cross-document conflict detection.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def structured_logging_middleware(request: Request, call_next):
        req_id = uuid.uuid4().hex[:8]
        t0 = time.perf_counter()
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - t0) * 1000, 2)
        response.headers["X-Request-ID"] = req_id
        logger.info(
            json.dumps(
                {
                    "event": "http_request",
                    "request_id": req_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status": response.status_code,
                    "duration_ms": duration_ms,
                }
            )
        )
        return response

    @app.get("/api/health")
    def health() -> dict:
        return {
            "status": "ok",
            "documents": len(engine.docs),
            "chunks": len(engine.chunks),
            "collections": engine.list_collections(),
            "embedder": engine.dense.embedder.name,
        }

    @app.get("/api/collections")
    def list_collections() -> dict:
        return {"collections": engine.list_collections()}

    @app.get("/api/documents")
    def list_documents(collection: str | None = Query(None)) -> dict:
        return {"documents": engine.list_documents(collection=collection)}

    @app.get("/api/documents/{doc_id}")
    def get_document(doc_id: str) -> dict:
        doc = engine.get_document(doc_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found.")
        return doc

    @app.get("/api/documents/{doc_id}/summary")
    def summarize_document(doc_id: str) -> dict:
        summary = engine.summarize_document(doc_id)
        if not summary:
            raise HTTPException(status_code=404, detail="Document not found.")
        return summary

    @app.post("/api/documents/upload")
    async def upload_document(
        file: UploadFile = File(...),
        collection: str = Form("default"),
    ) -> dict:
        filename = file.filename or "untitled.txt"
        suffix = Path(filename).suffix.lower()
        if suffix not in SUPPORTED_SUFFIXES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type '{suffix}'. Supported: {', '.join(SUPPORTED_SUFFIXES)}",
            )
        data = await file.read()
        if len(data) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="File exceeds 25 MB limit.")
        try:
            summary = engine.ingest_bytes(data, filename, collection=collection)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return {"document": summary}

    @app.post("/api/documents/seed")
    def seed_sample_documents() -> dict:
        if not _SAMPLE_DIR.exists():
            raise HTTPException(status_code=404, detail="Sample documents directory not found.")
        loaded = []
        for path in sorted(_SAMPLE_DIR.iterdir()):
            if path.suffix.lower() in SUPPORTED_SUFFIXES:
                col = "runbooks" if "runbook" in path.name else "security"
                loaded.append(engine.ingest_bytes(path.read_bytes(), path.name, collection=col))
        return {"seeded": len(loaded), "documents": loaded}

    @app.delete("/api/documents/{doc_id}")
    def delete_document(doc_id: str) -> dict:
        if not engine.delete_document(doc_id):
            raise HTTPException(status_code=404, detail="Document not found.")
        return {"deleted": doc_id}

    @app.post("/api/query")
    def query_documents(req: QueryRequest) -> dict:
        if req.bm25_weight == 0 and req.dense_weight == 0:
            raise HTTPException(status_code=400, detail="At least one of bm25_weight or dense_weight must be > 0.")
        try:
            return engine.query(
                req.query,
                top_k=req.top_k,
                bm25_weight=req.bm25_weight,
                dense_weight=req.dense_weight,
                rrf_k=req.rrf_k,
                collection=req.collection,
                doc_ids=req.doc_ids,
                use_expansion=req.use_expansion,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @app.post("/api/compare")
    def compare_documents(req: CompareRequest) -> dict:
        try:
            return engine.compare_documents(req.doc_id_a, req.doc_id_b)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @app.get("/api/analytics")
    def analytics() -> dict:
        return engine.get_analytics()

    @app.get("/api/eval/benchmark")
    def eval_benchmark() -> dict:
        from eval.benchmark import run_benchmark

        return run_benchmark()

    return app


app = create_app()
