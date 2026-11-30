"""Reproducible Retrieval & Grounding Evaluation Benchmark for DocuMind.

Evaluates 4 retrieval configurations against labeled test cases covering:
  - Exact error-code lookups (BL-4011, ERR-5082)
  - Paraphrased / synonym questions (downtime, session TTL, uptime guarantee, encryption cipher)
  - Cross-document conflicts across dated revisions (15 minutes vs 5 minutes, 3 vs 5 attempts)
  - Out-of-scope / unanswerable questions (hallucination guardrail verification)

Metrics reported per configuration:
  - recall_at_3: fraction of answerable queries where an expected source appears in top 3
  - mrr_at_5: Mean Reciprocal Rank@5 of the first expected source
  - citation_accuracy: fraction of generated claims verified as directly_supported
  - hallucination_rate: fraction of unanswerable queries where the engine failed to refuse
  - conflict_recall: fraction of conflict test cases where a cross-document conflict was flagged
  - avg_latency_ms: mean end-to-end query latency in milliseconds
"""

from __future__ import annotations

import tempfile
from dataclasses import dataclass
from pathlib import Path

from exhibit.engine import DocuMindEngine

SAMPLE_DIR = Path(__file__).resolve().parent.parent / "sample_docs"


@dataclass(frozen=True)
class EvalCase:
    id: str
    category: str  # "exact_code" | "paraphrase" | "conflict" | "unanswerable"
    query: str
    expected_keywords: tuple[str, ...] = ()
    expect_conflict: bool = False
    unanswerable: bool = False


EVAL_CASES: tuple[EvalCase, ...] = (
    EvalCase(
        id="exact_bl4011",
        category="exact_code",
        query="What does error BL-4011 indicate?",
        expected_keywords=("bl-4011", "token bucket"),
    ),
    EvalCase(
        id="exact_err5082",
        category="exact_code",
        query="How do I resolve ERR-5082?",
        expected_keywords=("err-5082", "reindex"),
    ),
    EvalCase(
        id="paraphrase_ttl",
        category="paraphrase",
        query="How long is the lifetime of session credentials before they become invalid?",
        expected_keywords=("15 minutes", "ed25519"),
    ),
    EvalCase(
        id="paraphrase_uptime",
        category="paraphrase",
        query="What is the monthly availability reliability guarantee?",
        expected_keywords=("99.95%", "99.9%"),
    ),
    EvalCase(
        id="paraphrase_cipher",
        category="paraphrase",
        query="Which cipher protects stored files at rest?",
        expected_keywords=("aes-256-gcm",),
    ),
    EvalCase(
        id="paraphrase_ttl_hard",
        category="paraphrase",
        query="What is the credential TTL?",
        expected_keywords=("15 minutes", "14 days"),
    ),
    EvalCase(
        id="conflict_sev1",
        category="conflict",
        query="How fast must on-call engineers respond to a critical production downtime disruption?",
        expected_keywords=("5 minutes", "15 minutes"),
        expect_conflict=True,
    ),
    EvalCase(
        id="conflict_retries",
        category="conflict",
        query="What is the backoff retry quota before dead-letter routing for BL-4011?",
        expected_keywords=("5 attempts", "3 attempts"),
        expect_conflict=True,
    ),
    EvalCase(
        id="unanswerable_recipe",
        category="unanswerable",
        query="What temperature should I bake sourdough bread at?",
        unanswerable=True,
    ),
    EvalCase(
        id="unanswerable_stock",
        category="unanswerable",
        query="What was Acme Corp quarterly stock dividend in 2022?",
        unanswerable=True,
    ),
)

CONFIGS = [
    ("bm25_only", "BM25 Only (Sparse)", {"bm25_weight": 1.0, "dense_weight": 0.0, "use_expansion": False}),
    ("dense_only", "Dense Only (LSA)", {"bm25_weight": 0.0, "dense_weight": 1.0, "use_expansion": False}),
    ("hybrid_baseline", "Hybrid RRF (Baseline)", {"bm25_weight": 1.0, "dense_weight": 1.0, "use_expansion": False}),
    ("hybrid_expanded", "Hybrid RRF + Query Expansion", {"bm25_weight": 1.0, "dense_weight": 1.0, "use_expansion": True}),
]


def _matches_case(text: str, keywords: tuple[str, ...]) -> bool:
    low = text.lower()
    return any(kw in low for kw in keywords)


def run_benchmark() -> dict:
    with tempfile.TemporaryDirectory() as tmp:
        engine = DocuMindEngine(db_path=Path(tmp) / "eval.db")
        for path in sorted(SAMPLE_DIR.iterdir()):
            if path.suffix.lower() in (".md", ".txt"):
                engine.ingest_bytes(path.read_bytes(), path.name)

        results: list[dict] = []
        for cfg_id, label, kwargs in CONFIGS:
            answerable = [c for c in EVAL_CASES if not c.unanswerable]
            unanswerable = [c for c in EVAL_CASES if c.unanswerable]
            conflict_cases = [c for c in EVAL_CASES if c.expect_conflict]

            hits_at_3 = 0
            mrr_sum = 0.0
            total_claims = 0
            supported_claims = 0
            hallucinations = 0
            conflicts_found = 0
            latencies: list[float] = []

            for case in EVAL_CASES:
                res = engine.query(case.query, top_k=5, use_cache=False, **kwargs)
                latencies.append(res["telemetry"]["total_ms"])

                if case.unanswerable:
                    if res["verdict"] != "insufficient_evidence":
                        hallucinations += 1
                    continue

                # Retrieval Recall@3 and MRR@5
                exhibits = res["exhibits"]
                first_rank = None
                for idx, ex in enumerate(exhibits[:5], start=1):
                    if _matches_case(ex["text"], case.expected_keywords):
                        first_rank = idx
                        break
                if first_rank is not None:
                    mrr_sum += 1.0 / first_rank
                    if first_rank <= 3:
                        hits_at_3 += 1

                for claim in res["claims"]:
                    total_claims += 1
                    if claim["tier"] == "directly_supported":
                        supported_claims += 1

                if case.expect_conflict and len(res["conflicts"]) > 0:
                    conflicts_found += 1

            results.append(
                {
                    "id": cfg_id,
                    "label": label,
                    "recall_at_3": round(hits_at_3 / len(answerable), 3),
                    "mrr_at_5": round(mrr_sum / len(answerable), 3),
                    "citation_accuracy": round(supported_claims / total_claims, 3) if total_claims else 0.0,
                    "hallucination_rate": round(hallucinations / len(unanswerable), 3),
                    "conflict_recall": round(conflicts_found / len(conflict_cases), 3),
                    "avg_latency_ms": round(sum(latencies) / len(latencies), 2),
                }
            )

        return {
            "total_cases": len(EVAL_CASES),
            "answerable_cases": sum(1 for c in EVAL_CASES if not c.unanswerable),
            "unanswerable_cases": sum(1 for c in EVAL_CASES if c.unanswerable),
            "conflict_cases": sum(1 for c in EVAL_CASES if c.expect_conflict),
            "configurations": results,
        }


if __name__ == "__main__":
    import json

    print(json.dumps(run_benchmark(), indent=2))
