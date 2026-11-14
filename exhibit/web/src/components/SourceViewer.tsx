"use client";

import { Calendar, FileText, Layers, MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import type { DocumentDetail } from "@/lib/types";

interface SourceViewerProps {
  doc: DocumentDetail | null;
  highlight: { start: number; end: number; label?: string; page?: number; heading?: string } | null;
  loading?: boolean;
}

export function SourceViewer({ doc, highlight, loading }: SourceViewerProps) {
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [doc?.id, highlight?.start, highlight?.end]);

  if (loading) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--text-muted)]">
        Loading source document...
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-8 text-center">
        <FileText className="mb-3 h-8 w-8 text-[var(--text-muted)]" />
        <p className="text-sm font-medium">EvidenceTrace Source Inspector</p>
        <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
          Click any citation badge like <span className="font-mono">[A]</span> or select a document from the library to inspect the exact source passage in context.
        </p>
      </div>
    );
  }

  const hasValidSpan =
    highlight &&
    highlight.start >= 0 &&
    highlight.end > highlight.start &&
    highlight.end <= doc.text.length;

  const before = hasValidSpan ? doc.text.slice(0, highlight.start) : doc.text;
  const target = hasValidSpan ? doc.text.slice(highlight.start, highlight.end) : "";
  const after = hasValidSpan ? doc.text.slice(highlight.end) : "";

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="border-b border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {highlight?.label && (
              <span className="inline-flex items-center rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-fg)]">
                [{highlight.label}]
              </span>
            )}
            <h3 className="text-sm font-semibold tracking-tight">{doc.title}</h3>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">{doc.filename}</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5" />
            Page {highlight?.page ?? 1} of {doc.page_count}
          </span>
          {highlight?.heading && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {highlight.heading}
            </span>
          )}
          {doc.effective_date && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Effective {doc.effective_date}
            </span>
          )}
        </div>
      </div>

      <div className="max-h-[620px] flex-1 overflow-y-auto p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap">
        {hasValidSpan ? (
          <>
            <span className="text-[var(--text-muted)]">{before}</span>
            <mark
              ref={markRef}
              className="rounded px-1 py-0.5 text-[var(--text)] ring-1"
              style={{
                backgroundColor: "var(--highlight)",
                borderColor: "var(--highlight-border)",
              }}
            >
              {target}
            </mark>
            <span className="text-[var(--text-muted)]">{after}</span>
          </>
        ) : (
          <span>{doc.text}</span>
        )}
      </div>
    </div>
  );
}
