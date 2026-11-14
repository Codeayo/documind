"""FastAPI application for DocuMind (Exhibit)."""

from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .documents import SUPPORTED_SUFFIXES
from .engine import DocuMindEngine

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB
_SAMPLE_DIR = Path(__file__).resolve().parent.parent / "sample_docs"


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    top_k: int = Field(6, ge=1, le=20)
    bm25_weight: float = Field(1.0, ge=0.0, le=5.0)
    dense_weight: float = Field(1.0, ge=0.0, le=5.0)
    rrf_k: int = Field(60, ge=1, le=200)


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

    @app.get("/api/health")
    def health() -> dict:
        return {
            "status": "ok",
            "documents": len(engine.docs),
            "chunks": len(engine.chunks),
            "embedder": engine.dense.embedder.name,
        }

    @app.get("/api/documents")
    def list_documents() -> dict:
        return {"documents": engine.list_documents()}

    @app.get("/api/documents/{doc_id}")
    def get_document(doc_id: str) -> dict:
        doc = engine.get_document(doc_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found.")
        return doc

    @app.post("/api/documents/upload")
    async def upload_document(file: UploadFile = File(...)) -> dict:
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
            summary = engine.ingest_bytes(data, filename)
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
                loaded.append(engine.ingest_bytes(path.read_bytes(), path.name))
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

    return app


app = create_app()
