"""SQLite persistence for documents, chunks, and query telemetry."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from .chunking import Chunk
from .documents import Document
from .text import Span

_SCHEMA = """
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    filename TEXT NOT NULL,
    effective_date TEXT,
    page_offsets_json TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL,
    collection TEXT NOT NULL DEFAULT 'default',
    version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS chunks (
    id TEXT PRIMARY KEY,
    doc_id TEXT NOT NULL,
    ordinal INTEGER NOT NULL,
    heading TEXT NOT NULL,
    start_offset INTEGER NOT NULL,
    end_offset INTEGER NOT NULL,
    sentences_json TEXT NOT NULL,
    text TEXT NOT NULL,
    index_text TEXT NOT NULL,
    FOREIGN KEY (doc_id) REFERENCES documents(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_chunks_doc_id ON chunks(doc_id, ordinal);

CREATE TABLE IF NOT EXISTS query_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query TEXT NOT NULL,
    mode TEXT NOT NULL,
    total_ms REAL NOT NULL,
    retrieval_ms REAL NOT NULL,
    docs_searched INTEGER NOT NULL,
    chunks_retrieved INTEGER NOT NULL,
    verdict TEXT NOT NULL,
    bm25_weight REAL NOT NULL,
    dense_weight REAL NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_query_logs_created_at ON query_logs(created_at DESC);
"""


class Storage:
    def __init__(self, db_path: str | Path) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=5.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA busy_timeout = 5000")
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            if str(self.db_path) != ":memory:":
                conn.execute("PRAGMA journal_mode = WAL")
            conn.executescript(_SCHEMA)
            # Safe migrations for pre-existing databases
            cols = {row["name"] for row in conn.execute("PRAGMA table_info(documents)")}
            if "collection" not in cols:
                conn.execute("ALTER TABLE documents ADD COLUMN collection TEXT NOT NULL DEFAULT 'default'")
            if "version" not in cols:
                conn.execute("ALTER TABLE documents ADD COLUMN version INTEGER NOT NULL DEFAULT 1")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_documents_collection ON documents(collection)")

    def save_document(self, doc: Document, chunks: list[Chunk]) -> Document:
        created_at = doc.created_at or datetime.now(timezone.utc).isoformat()
        doc.created_at = created_at
        with self._connect() as conn:
            prev = conn.execute(
                "SELECT MAX(version) AS v FROM documents WHERE filename = ? AND id != ?",
                (doc.filename, doc.id),
            ).fetchone()
            if prev and prev["v"] is not None:
                doc.version = int(prev["v"]) + 1
            conn.execute(
                """
                INSERT OR REPLACE INTO documents
                (id, title, filename, effective_date, page_offsets_json, text, created_at, collection, version)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    doc.id,
                    doc.title,
                    doc.filename,
                    doc.effective_date,
                    json.dumps(doc.page_offsets),
                    doc.text,
                    created_at,
                    doc.collection,
                    doc.version,
                ),
            )
            conn.execute("DELETE FROM chunks WHERE doc_id = ?", (doc.id,))
            conn.executemany(
                """
                INSERT INTO chunks
                (id, doc_id, ordinal, heading, start_offset, end_offset, sentences_json, text, index_text)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        c.id,
                        c.doc_id,
                        c.ordinal,
                        c.heading,
                        c.start,
                        c.end,
                        json.dumps([[s.start, s.end] for s in c.sentences]),
                        c.text,
                        c.index_text,
                    )
                    for c in chunks
                ],
            )
        return doc

    def delete_document(self, doc_id: str) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
            return cur.rowcount > 0

    def load_all(self) -> tuple[dict[str, Document], list[Chunk]]:
        docs: dict[str, Document] = {}
        chunks: list[Chunk] = []
        with self._connect() as conn:
            for row in conn.execute("SELECT * FROM documents ORDER BY created_at DESC"):
                docs[row["id"]] = Document(
                    id=row["id"],
                    title=row["title"],
                    filename=row["filename"],
                    effective_date=row["effective_date"],
                    page_offsets=json.loads(row["page_offsets_json"]),
                    text=row["text"],
                    created_at=row["created_at"],
                    collection=row["collection"] if "collection" in row.keys() else "default",
                    version=int(row["version"]) if "version" in row.keys() else 1,
                )
            for row in conn.execute("SELECT * FROM chunks ORDER BY doc_id, ordinal"):
                spans = [Span(s[0], s[1]) for s in json.loads(row["sentences_json"])]
                chunks.append(
                    Chunk(
                        id=row["id"],
                        doc_id=row["doc_id"],
                        ordinal=row["ordinal"],
                        heading=row["heading"],
                        start=row["start_offset"],
                        end=row["end_offset"],
                        sentences=spans,
                        text=row["text"],
                        index_text=row["index_text"],
                    )
                )
        return docs, chunks

    def log_query(
        self,
        *,
        query: str,
        mode: str,
        total_ms: float,
        retrieval_ms: float,
        docs_searched: int,
        chunks_retrieved: int,
        verdict: str,
        bm25_weight: float,
        dense_weight: float,
    ) -> None:
        now = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO query_logs
                (query, mode, total_ms, retrieval_ms, docs_searched, chunks_retrieved,
                 verdict, bm25_weight, dense_weight, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    query,
                    mode,
                    round(total_ms, 2),
                    round(retrieval_ms, 2),
                    docs_searched,
                    chunks_retrieved,
                    verdict,
                    bm25_weight,
                    dense_weight,
                    now,
                ),
            )

    def get_analytics(self, limit: int = 25) -> dict:
        with self._connect() as conn:
            agg = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_queries,
                    COALESCE(AVG(total_ms), 0) AS avg_total_ms,
                    COALESCE(AVG(retrieval_ms), 0) AS avg_retrieval_ms,
                    COALESCE(AVG(chunks_retrieved), 0) AS avg_chunks_retrieved
                FROM query_logs
                """
            ).fetchone()
            verdicts = {
                row["verdict"]: row["cnt"]
                for row in conn.execute(
                    "SELECT verdict, COUNT(*) AS cnt FROM query_logs GROUP BY verdict"
                )
            }
            recent = [
                dict(row)
                for row in conn.execute(
                    "SELECT * FROM query_logs ORDER BY id DESC LIMIT ?", (limit,)
                )
            ]
        return {
            "total_queries": agg["total_queries"],
            "avg_total_ms": round(float(agg["avg_total_ms"]), 2),
            "avg_retrieval_ms": round(float(agg["avg_retrieval_ms"]), 2),
            "avg_chunks_retrieved": round(float(agg["avg_chunks_retrieved"]), 2),
            "verdict_distribution": verdicts,
            "recent_queries": recent,
        }
