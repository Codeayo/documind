import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  FileSearch,
  GitCompare,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const FEATURES = [
  {
    icon: Layers,
    title: "Hybrid BM25 + Dense RRF",
    body: "Combines Okapi BM25 lexical matching (exact error codes, IDs, clauses) with dense semantic vectors via Reciprocal Rank Fusion and live weight controls.",
  },
  {
    icon: ShieldCheck,
    title: "EvidenceTrace Claim Verification",
    body: "Every sentence in an answer is checked against its cited exhibit for lexical coverage and numeric consistency—never inventing citations or fake probabilities.",
  },
  {
    icon: FileSearch,
    title: "Exact Span Highlighting",
    body: "Click any [A] or [B] citation to jump directly to the source document, page number, and highlighted character span in context.",
  },
  {
    icon: GitCompare,
    title: "Cross-Document Conflict Detection",
    body: "Automatically flags when two sources state different figures on the same topic and identifies which document is newer by effective date.",
  },
  {
    icon: BarChart3,
    title: "Developer Transparency Dashboard",
    body: "Inspect retrieval latency, total query time, BM25 vs. dense rank contributions, RRF scores, and logged SQLite query traces.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-fg)]">
              DM
            </span>
            <span className="text-sm font-semibold tracking-tight">DocuMind</span>
            <span className="rounded-full border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              EvidenceTrace
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/workspace"
              className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-fg)] hover:opacity-90"
            >
              Open Workspace
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
            Verifiable Document Intelligence
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            Stop trusting unverified AI summaries. Inspect the evidence behind every claim.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[var(--text-muted)]">
            DocuMind is a hybrid retrieval and grounding workspace built for technical teams,
            researchers, and students. It pairs BM25 + dense vector search with{" "}
            <strong className="font-medium text-[var(--text)]">EvidenceTrace</strong>—showing
            exactly which retriever surfaced each passage, verifying numeric &amp; lexical support,
            and flagging cross-document conflicts.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-fg)] hover:opacity-90"
            >
              Launch Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/workspace?tab=analytics"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium hover:border-[var(--text-muted)]"
            >
              View Retrieval Telemetry
            </Link>
          </div>
        </div>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <Icon className="h-5 w-5 text-[var(--text)]" />
                <h2 className="mt-3 text-sm font-semibold">{f.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">{f.body}</p>
              </div>
            );
          })}
        </section>

        <section className="mt-16 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold">Works 100% locally—no paid API key required</h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Runs offline with BM25, Hashed-LSA dense embeddings, SQLite persistence, and
                extractive claim composition. Optionally connect Gemini or OpenAI via environment variables.
              </p>
            </div>
            <Link
              href="/workspace"
              className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium hover:border-[var(--text)]"
            >
              Try with Sample Docs →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
