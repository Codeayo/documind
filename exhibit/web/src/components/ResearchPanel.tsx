"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { ClaimVerification, ConfidenceTier, ExhibitItem, QueryResponse } from "@/lib/types";

interface ResearchPanelProps {
  hasDocuments: boolean;
  collections: string[];
  lastResult: QueryResponse | null;
  onResult: (res: QueryResponse) => void;
  onInspectExhibit: (exhibit: ExhibitItem) => void;
}

const SAMPLE_QUESTIONS = [
  "What does error BL-4011 indicate and how many retry attempts are allowed?",
  "Within how many minutes must Sev-1 outages be acknowledged?",
  "How are uploaded documents encrypted and what is the max file size?",
  "What is ERR-5082 and how do I fix it?",
];

const TIER_META: Record<
  ConfidenceTier,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  directly_supported: {
    label: "Directly Supported",
    className:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
    icon: CheckCircle2,
  },
  weakly_supported: {
    label: "Weakly Supported",
    className:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    icon: HelpCircle,
  },
  contradicted: {
    label: "Contradicted",
    className:
      "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300",
    icon: XCircle,
  },
  insufficient_evidence: {
    label: "Insufficient Evidence",
    className:
      "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300",
    icon: ShieldAlert,
  },
};

export function ResearchPanel({
  hasDocuments,
  collections,
  lastResult,
  onResult,
  onInspectExhibit,
}: ResearchPanelProps) {
  const [query, setQuery] = useState("");
  const [bm25Weight, setBm25Weight] = useState(1.0);
  const [denseWeight, setDenseWeight] = useState(1.0);
  const [topK, setTopK] = useState(6);
  const [collection, setCollection] = useState("all");
  const [useExpansion, setUseExpansion] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [expandedClaim, setExpandedClaim] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runQuery = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.query({
        query: trimmed,
        top_k: topK,
        bm25_weight: bm25Weight,
        dense_weight: denseWeight,
        collection: collection === "all" ? undefined : collection,
        use_expansion: useExpansion,
      });
      onResult(res);
      if (res.exhibits.length > 0) {
        onInspectExhibit(res.exhibits[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed.");
    } finally {
      setLoading(false);
    }
  };

  const renderAnswerWithCitations = (text: string, exhibits: ExhibitItem[]) => {
    const byLabel = new Map(exhibits.map((e) => [e.label, e]));
    const parts = text.split(/(\[[A-Z]\])/g);
    return parts.map((part, i) => {
      const match = part.match(/^\[([A-Z])\]$/);
      if (match) {
        const ex = byLabel.get(match[1]);
        if (ex) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onInspectExhibit(ex)}
              title={`${ex.doc_title} (p.${ex.page})`}
              className="mx-0.5 inline-flex items-center rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-fg)] hover:opacity-85"
            >
              {part}
            </button>
          );
        }
      }
      return <span key={i}>{part}</span>;
    });
  };

  const renderClaim = (claim: ClaimVerification, idx: number) => {
    const meta = TIER_META[claim.tier];
    const Icon = meta.icon;
    const isOpen = expandedClaim === idx;
    const byLabel = new Map((lastResult?.exhibits ?? []).map((e) => [e.label, e]));

    return (
      <div
        key={idx}
        className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex-1 leading-relaxed">
            {renderAnswerWithCitations(claim.text, lastResult?.exhibits ?? [])}
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.className}`}
          >
            <Icon className="h-3 w-3" />
            {meta.label}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span>Lexical coverage: {Math.round(claim.coverage * 100)}%</span>
            {claim.matched_numbers.length > 0 && (
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                Verified figures: {claim.matched_numbers.join(", ")}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpandedClaim(isOpen ? null : idx)}
            className="inline-flex items-center gap-1 font-medium text-[var(--text)] hover:underline"
          >
            Inspect trace
            {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        {isOpen && (
          <div className="mt-2 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--text-muted)] space-y-1">
            <p>{claim.reason}</p>
            {claim.citations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {claim.citations.map((lbl) => {
                  const ex = byLabel.get(lbl);
                  if (!ex) return null;
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => onInspectExhibit(ex)}
                      className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] hover:border-[var(--text)]"
                    >
                      [{lbl}] {ex.doc_title} · p.{ex.page}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runQuery(query);
        }}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
      >
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              hasDocuments
                ? "Ask a question about your documents (e.g., error codes, SLAs, specs)..."
                : "Upload documents or load the sample corpus first..."
            }
            disabled={!hasDocuments || loading}
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={() => setShowControls(!showControls)}
            title="Configure Hybrid Retrieval Weights"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Weights
          </button>
          <button
            type="submit"
            disabled={!hasDocuments || loading || !query.trim()}
            className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-fg)] disabled:opacity-50"
          >
            {loading ? "Tracing..." : "Search"}
          </button>
        </div>

        {showControls && (
          <div className="mt-3 grid gap-4 border-t border-[var(--border)] pt-3 text-xs sm:grid-cols-3">
            <label className="space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span>BM25 Weight</span>
                <span>{bm25Weight.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={bm25Weight}
                onChange={(e) => setBm25Weight(parseFloat(e.target.value))}
                className="w-full accent-[var(--text)]"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span>Dense Weight</span>
                <span>{denseWeight.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={denseWeight}
                onChange={(e) => setDenseWeight(parseFloat(e.target.value))}
                className="w-full accent-[var(--text)]"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between font-mono text-[11px]">
                <span>Top-K Exhibits</span>
                <span>{topK}</span>
              </div>
              <input
                type="range"
                min="2"
                max="12"
                step="1"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value, 10))}
                className="w-full accent-[var(--text)]"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px]">Collection Scope</span>
              <select
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
                className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
              >
                <option value="all">All Collections</option>
                {collections.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 pt-4 font-mono text-[11px]">
              <input
                type="checkbox"
                checked={useExpansion}
                onChange={(e) => setUseExpansion(e.target.checked)}
              />
              Synonym Query Expansion
            </label>
          </div>
        )}
      </form>

      {hasDocuments && (
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_QUESTIONS.map((sq) => (
            <button
              key={sq}
              type="button"
              onClick={() => {
                setQuery(sq);
                runQuery(sq);
              }}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--text-muted)] hover:border-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
            >
              {sq}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {lastResult && (
        <div className="space-y-4">
          {/* Answer & Verdict */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  EvidenceTrace Answer
                </span>
                <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {lastResult.mode === "llm" ? `LLM: ${lastResult.model}` : "Extractive Mode (Offline)"}
                </span>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  lastResult.verdict === "grounded"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : lastResult.verdict === "partial"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      : "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                }`}
              >
                {lastResult.verdict === "grounded"
                  ? "All Claims Supported"
                  : lastResult.verdict === "partial"
                    ? "Partial Evidence Support"
                    : "Insufficient Source Evidence"}
              </span>
            </div>

            {lastResult.verdict === "insufficient_evidence" && lastResult.claims.length === 0 ? (
              <div className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <p className="font-medium text-[var(--text)]">Insufficient evidence in indexed documents</p>
                  <p className="mt-0.5">
                    DocuMind refused to invent an answer or fabricate citations because the retrieved passages do not contain enough grounded support for this query.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed">
                {renderAnswerWithCitations(lastResult.answer, lastResult.exhibits)}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-[var(--text-muted)]">
              <span>total: {lastResult.telemetry.total_ms}ms</span>
              <span>retrieval: {lastResult.telemetry.retrieval_ms}ms</span>
              <span>docs: {lastResult.telemetry.docs_searched}</span>
              <span>exhibits: {lastResult.telemetry.chunks_retrieved}</span>
              {lastResult.telemetry.cache_hit && <span className="text-emerald-600 dark:text-emerald-400">cache hit</span>}
              {lastResult.telemetry.query_expanded && <span>query expanded</span>}
            </div>
          </div>

          {/* Conflict Alerts */}
          {lastResult.conflicts.length > 0 && (
            <div className="space-y-2 rounded-xl border border-amber-300/70 bg-amber-50/50 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Cross-Document Conflict Detected
              </div>
              {lastResult.conflicts.map((c, idx) => (
                <div key={idx} className="space-y-1 text-xs">
                  <p className="font-medium">
                    Topic “{c.topic}”: {c.a.doc_title} ({c.a_values.join(", ")}) vs {c.b.doc_title} (
                    {c.b_values.join(", ")})
                  </p>
                  <p className="text-[var(--text-muted)]">{c.resolution}</p>
                </div>
              ))}
            </div>
          )}

          {/* Per-claim Verification */}
          {lastResult.claims.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Claim-Level Evidence Verification ({lastResult.claims.length})
              </h4>
              <div className="space-y-2">{lastResult.claims.map(renderClaim)}</div>
            </div>
          )}

          {/* Retrieved Exhibits */}
          {lastResult.exhibits.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Retrieved Exhibits (RRF Fusion)
              </h4>
              <div className="space-y-2">
                {lastResult.exhibits.map((ex) => (
                  <button
                    key={ex.chunk_id}
                    type="button"
                    onClick={() => onInspectExhibit(ex)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left hover:border-[var(--text-muted)] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-fg)]">
                          [{ex.label}]
                        </span>
                        <span className="text-xs font-medium">{ex.doc_title}</span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          p.{ex.page} {ex.heading ? `· ${ex.heading}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {ex.superseded_by && (
                          <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[10px] text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                            Outdated · superseded by {ex.superseded_by}
                          </span>
                        )}
                        <span className="rounded-full border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {ex.primary_source === "both"
                            ? "BM25 + Dense"
                            : ex.primary_source === "bm25"
                              ? "BM25"
                              : "Dense"}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-muted)]">{ex.text}</p>
                    <div className="mt-2 flex flex-wrap gap-3 font-mono text-[10px] text-[var(--text-muted)]">
                      <span>RRF: {ex.rrf_score}</span>
                      <span>
                        BM25: {ex.bm25_rank ? `#${ex.bm25_rank} (${ex.bm25_score})` : "—"}
                      </span>
                      <span>
                        Dense: {ex.dense_rank ? `#${ex.dense_rank} (${ex.dense_score})` : "—"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
