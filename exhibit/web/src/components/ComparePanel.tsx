"use client";

import { AlertTriangle, CheckCircle2, GitCompare, Sparkles } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import type { CompareResponse, DocumentSummary, EvidenceRef } from "@/lib/types";

interface ComparePanelProps {
  documents: DocumentSummary[];
  onInspectEvidence: (ref: EvidenceRef, label?: string) => void;
}

export function ComparePanel({ documents, onInspectEvidence }: ComparePanelProps) {
  const [docA, setDocA] = useState<string>(documents[0]?.id ?? "");
  const [docB, setDocB] = useState<string>(documents[1]?.id ?? "");
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    if (!docA || !docB) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.compare(docA, docB);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  };

  if (documents.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-10 text-center">
        <GitCompare className="mx-auto mb-3 h-8 w-8 text-[var(--text-muted)]" />
        <p className="text-sm font-medium">Upload at least 2 documents to compare</p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Document Comparison detects overlapping claims, numeric conflicts, and unique sections with source citations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
            Document A (Baseline)
          </label>
          <select
            value={docA}
            onChange={(e) => setDocA(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.filename})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
            Document B (Target)
          </label>
          <select
            value={docB}
            onChange={(e) => setDocB(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.filename})
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleCompare}
          disabled={loading || !docA || !docB || docA === docB}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] disabled:opacity-50"
        >
          <GitCompare className="h-4 w-4" />
          {loading ? "Comparing..." : "Compare Documents"}
        </button>
      </div>

      {docA === docB && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Select two different documents to run a comparison.
        </p>
      )}
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          {/* Conflicts */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Conflicting Statements ({result.conflicts.length})
            </h3>
            {result.conflicts.length === 0 ? (
              <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--text-muted)]">
                No numeric or unit conflicts detected between these two documents.
              </p>
            ) : (
              <div className="space-y-3">
                {result.conflicts.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-amber-300/70 bg-amber-50/50 p-4 dark:border-amber-800/60 dark:bg-amber-950/20"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                        Conflict on “{c.topic}” ({c.a_values.join(", ")} vs {c.b_values.join(", ")})
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        similarity {c.similarity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{c.resolution}</p>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <button
                        onClick={() => onInspectEvidence(c.a, "A")}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left hover:border-[var(--text-muted)] transition-colors"
                      >
                        <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                          <span>{c.a.doc_title}</span>
                          <span>p.{c.a.page}</span>
                        </div>
                        <p className="text-xs">{c.a.text}</p>
                      </button>
                      <button
                        onClick={() => onInspectEvidence(c.b, "B")}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left hover:border-[var(--text-muted)] transition-colors"
                      >
                        <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                          <span>{c.b.doc_title}</span>
                          <span>p.{c.b.page}</span>
                        </div>
                        <p className="text-xs">{c.b.text}</p>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Similarities */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Aligned Statements ({result.similarities.length})
            </h3>
            {result.similarities.length === 0 ? (
              <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--text-muted)]">
                No strongly overlapping sentences found.
              </p>
            ) : (
              <div className="space-y-2">
                {result.similarities.map((s, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 md:grid-cols-2"
                  >
                    <button
                      onClick={() => onInspectEvidence(s.a, "A")}
                      className="text-left hover:underline"
                    >
                      <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                        {s.a.doc_title} · p.{s.a.page}
                      </span>
                      <span className="text-xs">{s.a.text}</span>
                    </button>
                    <button
                      onClick={() => onInspectEvidence(s.b, "B")}
                      className="text-left hover:underline"
                    >
                      <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                        {s.b.doc_title} · p.{s.b.page} · sim {s.similarity}
                      </span>
                      <span className="text-xs">{s.b.text}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Unique Differences */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5" /> Unique to {result.doc_a.title} ({result.unique_to_a.length})
              </h4>
              {result.unique_to_a.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">None detected.</p>
              ) : (
                <ul className="space-y-2">
                  {result.unique_to_a.map((u, idx) => (
                    <li key={idx}>
                      <button
                        onClick={() => onInspectEvidence(u, "A")}
                        className="w-full rounded-lg bg-[var(--bg-subtle)] p-2.5 text-left text-xs hover:ring-1 hover:ring-[var(--border)]"
                      >
                        <span className="mb-0.5 block font-mono text-[10px] text-[var(--text-muted)]">
                          p.{u.page} {u.heading ? `· ${u.heading}` : ""}
                        </span>
                        {u.text}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5" /> Unique to {result.doc_b.title} ({result.unique_to_b.length})
              </h4>
              {result.unique_to_b.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">None detected.</p>
              ) : (
                <ul className="space-y-2">
                  {result.unique_to_b.map((u, idx) => (
                    <li key={idx}>
                      <button
                        onClick={() => onInspectEvidence(u, "B")}
                        className="w-full rounded-lg bg-[var(--bg-subtle)] p-2.5 text-left text-xs hover:ring-1 hover:ring-[var(--border)]"
                      >
                        <span className="mb-0.5 block font-mono text-[10px] text-[var(--text-muted)]">
                          p.{u.page} {u.heading ? `· ${u.heading}` : ""}
                        </span>
                        {u.text}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
