"use client";

import { Activity, Clock, Database, FlaskConical, Layers, RefreshCw } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { AnalyticsResponse, BenchmarkReport, QueryResponse } from "@/lib/types";

interface AnalyticsPanelProps {
  analytics: AnalyticsResponse | null;
  lastQuery: QueryResponse | null;
  onRefresh: () => void;
}

export function AnalyticsPanel({ analytics, lastQuery, onRefresh }: AnalyticsPanelProps) {
  const [benchmark, setBenchmark] = useState<BenchmarkReport | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  const runEval = async () => {
    setRunningBench(true);
    try {
      const report = await api.benchmark();
      setBenchmark(report);
    } finally {
      setRunningBench(false);
    }
  };
  if (!analytics) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--text-muted)]">
        Loading retrieval telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Developer Transparency & Retrieval Telemetry</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Live SQLite query logs, index statistics, and RRF rank-fusion score breakdowns.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs hover:border-[var(--text-muted)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Indexed Corpus</span>
            <Database className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">
            {analytics.corpus.documents} docs
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            {analytics.corpus.chunks} chunks · {analytics.corpus.vocabulary_size} terms
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Queries</span>
            <Activity className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{analytics.total_queries}</p>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            avg {analytics.avg_chunks_retrieved} chunks / query
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Avg Retrieval Latency</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{analytics.avg_retrieval_ms} ms</p>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            avg total: {analytics.avg_total_ms} ms
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Embedder</span>
            <Layers className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-lg font-semibold">{analytics.corpus.embedder}</p>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            LLM: {analytics.corpus.llm_configured ? "Configured" : "Offline Extractive"}
          </p>
        </div>
      </div>

      {/* Latest Query RRF Breakdown */}
      {lastQuery && lastQuery.exhibits.length > 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Latest Query RRF Breakdown — “{lastQuery.query}”
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[11px] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Exhibit</th>
                  <th className="py-2 pr-3">Document</th>
                  <th className="py-2 pr-3">BM25 Rank / Score</th>
                  <th className="py-2 pr-3">Dense Rank / Cos</th>
                  <th className="py-2 pr-3">RRF Score</th>
                  <th className="py-2">Contributor</th>
                </tr>
              </thead>
              <tbody>
                {lastQuery.exhibits.map((ex) => (
                  <tr key={ex.chunk_id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3 font-semibold">[{ex.label}]</td>
                    <td className="py-2 pr-3 font-sans">
                      {ex.doc_title} <span className="text-[var(--text-muted)]">p.{ex.page}</span>
                    </td>
                    <td className="py-2 pr-3">
                      {ex.bm25_rank ? `#${ex.bm25_rank} (${ex.bm25_score})` : "—"}
                    </td>
                    <td className="py-2 pr-3">
                      {ex.dense_rank ? `#${ex.dense_rank} (${ex.dense_score})` : "—"}
                    </td>
                    <td className="py-2 pr-3 font-semibold">{ex.rrf_score}</td>
                    <td className="py-2">{ex.primary_source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Evaluation Benchmark */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              <FlaskConical className="h-3.5 w-3.5" /> Retrieval &amp; Grounding Evaluation Benchmark
            </h4>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Measures Recall@3, MRR@5, Citation Accuracy, Hallucination Rate, and Conflict Recall across 4 retrieval modes.
            </p>
          </div>
          <button
            onClick={runEval}
            disabled={runningBench}
            className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-fg)] disabled:opacity-50"
          >
            {runningBench ? "Evaluating..." : "Run Live Benchmark"}
          </button>
        </div>

        {benchmark && (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[11px] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Configuration</th>
                  <th className="py-2 pr-3">Recall@3</th>
                  <th className="py-2 pr-3">MRR@5</th>
                  <th className="py-2 pr-3">Citation Acc</th>
                  <th className="py-2 pr-3">Hallucination</th>
                  <th className="py-2 pr-3">Conflict Recall</th>
                  <th className="py-2">Avg Latency</th>
                </tr>
              </thead>
              <tbody>
                {benchmark.configurations.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3 font-sans font-medium">{c.label}</td>
                    <td className="py-2 pr-3">{(c.recall_at_3 * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3">{c.mrr_at_5.toFixed(3)}</td>
                    <td className="py-2 pr-3">{(c.citation_accuracy * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3">{(c.hallucination_rate * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3">{(c.conflict_recall * 100).toFixed(1)}%</td>
                    <td className="py-2">{c.avg_latency_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Queries Log */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          Recent Query Traces
        </h4>
        {analytics.recent_queries.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Run a query in the Research tab to record traces.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] font-mono text-[11px] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Query</th>
                  <th className="py-2 pr-3">Verdict</th>
                  <th className="py-2 pr-3">Retrieval</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2">Weights (BM25 / Dense)</th>
                </tr>
              </thead>
              <tbody>
                {analytics.recent_queries.map((q) => (
                  <tr key={q.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3 font-medium">{q.query}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{q.verdict}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{q.retrieval_ms} ms</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{q.total_ms} ms</td>
                    <td className="py-2 font-mono text-[11px]">
                      {q.bm25_weight} / {q.dense_weight}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
