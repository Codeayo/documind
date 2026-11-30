"use client";

import Link from "next/link";
import {
  BarChart3,
  Database,
  FileText,
  GitCompare,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import { ComparePanel } from "@/components/ComparePanel";
import { ResearchPanel } from "@/components/ResearchPanel";
import { SourceViewer } from "@/components/SourceViewer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { api } from "@/lib/api";
import type {
  AnalyticsResponse,
  DocumentDetail,
  DocumentSummary,
  DocumentSummaryReport,
  EvidenceRef,
  ExhibitItem,
  QueryResponse,
} from "@/lib/types";

type Tab = "research" | "library" | "compare" | "analytics";

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as Tab) || "research";

  const [tab, setTab] = useState<Tab>(initialTab);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [collections, setCollections] = useState<string[]>(["default"]);
  const [selectedCollection, setSelectedCollection] = useState<string>("all");
  const [uploadCollection, setUploadCollection] = useState<string>("default");
  const [docSummary, setDocSummary] = useState<DocumentSummaryReport | null>(null);
  const [activeDoc, setActiveDoc] = useState<DocumentDetail | null>(null);
  const [highlight, setHighlight] = useState<{
    start: number;
    end: number;
    label?: string;
    page?: number;
    heading?: string;
  } | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [lastQuery, setLastQuery] = useState<QueryResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const refreshDocuments = useCallback(async () => {
    try {
      const [data, cols] = await Promise.all([api.listDocuments(), api.listCollections()]);
      setDocuments(data.documents);
      setCollections(cols.collections);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Failed to connect to DocuMind API.");
    }
  }, []);

  const refreshAnalytics = useCallback(async () => {
    try {
      const data = await api.analytics();
      setAnalytics(data);
    } catch {
      // ignore if backend not ready yet
    }
  }, []);

  useEffect(() => {
    refreshDocuments();
    refreshAnalytics();
  }, [refreshDocuments, refreshAnalytics]);

  const openDocument = async (
    docId: string,
    span?: { start: number; end: number; label?: string; page?: number; heading?: string }
  ) => {
    setDocLoading(true);
    try {
      const detail = await api.getDocument(docId);
      setActiveDoc(detail);
      setHighlight(span ?? null);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Failed to load document.");
    } finally {
      setDocLoading(false);
    }
  };

  const handleInspectExhibit = (ex: ExhibitItem) => {
    openDocument(ex.doc_id, {
      start: ex.start,
      end: ex.end,
      label: ex.label,
      page: ex.page,
      heading: ex.heading,
    });
  };

  const handleInspectEvidence = (ref: EvidenceRef, label?: string) => {
    openDocument(ref.doc_id, {
      start: ref.start,
      end: ref.end,
      label,
      page: ref.page,
      heading: ref.heading,
    });
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setBannerError(null);
    try {
      for (const file of Array.from(files)) {
        await api.uploadDocument(file, uploadCollection.trim() || "default");
      }
      await refreshDocuments();
      await refreshAnalytics();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSummarize = async (docId: string) => {
    try {
      const report = await api.summarizeDocument(docId);
      setDocSummary(report);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Failed to summarize document.");
    }
  };

  const handleSeedSamples = async () => {
    setUploading(true);
    setBannerError(null);
    try {
      await api.seedSamples();
      await refreshDocuments();
      await refreshAnalytics();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Failed to load sample corpus.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteDocument(id);
      if (activeDoc?.id === id) {
        setActiveDoc(null);
        setHighlight(null);
      }
      await refreshDocuments();
      await refreshAnalytics();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const navItems: { id: Tab; label: string; icon: typeof Search }[] = [
    { id: "research", label: "Research & Trace", icon: Search },
    { id: "library", label: `Library (${documents.length})`, icon: Database },
    { id: "compare", label: "Compare", icon: GitCompare },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-fg)]">
                DM
              </span>
              <span className="text-sm font-semibold tracking-tight">DocuMind</span>
            </Link>

            <nav className="flex flex-wrap items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      if (item.id === "analytics") refreshAnalytics();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {documents.length === 0 && (
              <button
                onClick={handleSeedSamples}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium hover:border-[var(--text)] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Sample Docs
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {bannerError && (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            <span>{bannerError}</span>
            <button onClick={() => setBannerError(null)} className="font-mono underline">
              dismiss
            </button>
          </div>
        )}

        {tab === "analytics" ? (
          <AnalyticsPanel
            analytics={analytics}
            lastQuery={lastQuery}
            onRefresh={refreshAnalytics}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {tab === "research" && (
                <ResearchPanel
                  hasDocuments={documents.length > 0}
                  collections={collections}
                  lastResult={lastQuery}
                  onResult={(res) => {
                    setLastQuery(res);
                    refreshAnalytics();
                  }}
                  onInspectExhibit={handleInspectExhibit}
                />
              )}

              {tab === "library" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-subtle)] p-6 text-center">
                    <Upload className="mx-auto mb-2 h-6 w-6 text-[var(--text-muted)]" />
                    <p className="text-sm font-medium">Upload PDF, DOCX, Markdown, or TXT documents</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Structure-aware chunking preserves headings, page offsets, versions, and effective dates.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <input
                        type="text"
                        value={uploadCollection}
                        onChange={(e) => setUploadCollection(e.target.value)}
                        placeholder="Collection name"
                        className="w-36 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                      />
                      <label className="cursor-pointer rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] hover:opacity-90">
                        {uploading ? "Indexing..." : "Select Files"}
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.docx,.txt,.md,.markdown"
                          onChange={(e) => handleUploadFiles(e.target.files)}
                          className="hidden"
                        />
                      </label>
                      <button
                        onClick={handleSeedSamples}
                        disabled={uploading}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium hover:border-[var(--text)] disabled:opacity-50"
                      >
                        Load 3 Sample Docs
                      </button>
                    </div>
                  </div>

                  {collections.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {["all", ...collections].map((col) => (
                        <button
                          key={col}
                          onClick={() => setSelectedCollection(col)}
                          className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${
                            selectedCollection === col
                              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                          }`}
                        >
                          {col === "all" ? "All collections" : col}
                        </button>
                      ))}
                    </div>
                  )}

                  {docSummary && (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          Executive Summary &amp; Entities — {docSummary.title} (v{docSummary.version})
                        </span>
                        <button onClick={() => setDocSummary(null)} className="font-mono text-[11px] underline">
                          close
                        </button>
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-[var(--text-muted)]">
                        {docSummary.summary_points.map((pt, idx) => (
                          <li key={idx}>
                            {pt.text}{" "}
                            <span className="font-mono text-[10px]">
                              (p.{pt.page}{pt.heading ? ` · ${pt.heading}` : ""})
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-3 pt-1 font-mono text-[11px] text-[var(--text-muted)]">
                        {docSummary.entities.codes.length > 0 && (
                          <span>Codes: {docSummary.entities.codes.join(", ")}</span>
                        )}
                        {docSummary.entities.dates.length > 0 && (
                          <span>Dates: {docSummary.entities.dates.join(", ")}</span>
                        )}
                        {docSummary.entities.figures.length > 0 && (
                          <span>Figures: {docSummary.entities.figures.slice(0, 6).join(", ")}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {documents.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                      No documents indexed yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {documents
                        .filter((d) => selectedCollection === "all" || d.collection === selectedCollection)
                        .map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
                        >
                          <button
                            onClick={() => openDocument(d.id)}
                            className="flex min-w-0 flex-1 items-start gap-3 text-left"
                          >
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium hover:underline">
                                {d.title}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                                {d.filename} · [{d.collection}] · v{d.version} · {d.page_count}p · {d.chunk_count} chunks
                                {d.effective_date ? ` · effective ${d.effective_date}` : ""}
                              </p>
                            </div>
                          </button>
                          <button
                            onClick={() => handleSummarize(d.id)}
                            className="rounded-md border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            Summary
                          </button>
                          <button
                            onClick={() => handleDelete(d.id)}
                            aria-label={`Delete ${d.title}`}
                            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === "compare" && (
                <ComparePanel
                  documents={documents}
                  onInspectEvidence={handleInspectEvidence}
                />
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="lg:sticky lg:top-20">
                <SourceViewer doc={activeDoc} highlight={highlight} loading={docLoading} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-xs text-[var(--text-muted)]">
          Loading DocuMind Workspace...
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}
