export interface DocumentSummary {
  id: string;
  title: string;
  filename: string;
  effective_date: string | null;
  collection: string;
  version: number;
  page_count: number;
  word_count: number;
  chunk_count: number;
  created_at: string;
}

export interface DocumentSummaryReport {
  doc_id: string;
  title: string;
  collection: string;
  version: number;
  effective_date: string | null;
  summary_points: { text: string; heading: string; page: number }[];
  entities: { dates: string[]; codes: string[]; figures: string[] };
  sections: string[];
}

export interface DocumentDetail extends DocumentSummary {
  text: string;
  page_offsets: number[];
  chunks: {
    id: string;
    ordinal: number;
    heading: string;
    start: number;
    end: number;
    page: number;
    preview: string;
  }[];
}

export type ConfidenceTier =
  | "directly_supported"
  | "weakly_supported"
  | "contradicted"
  | "insufficient_evidence";

export interface ClaimVerification {
  text: string;
  citations: string[];
  tier: ConfidenceTier;
  relation: string;
  support_score: number;
  coverage: number;
  matched_numbers: string[];
  mismatched_numbers: [string, string][];
  reason: string;
}

export interface ExhibitItem {
  label: string;
  chunk_id: string;
  doc_id: string;
  doc_title: string;
  filename: string;
  collection?: string;
  version?: number;
  effective_date: string | null;
  superseded_by?: string | null;
  page: number;
  heading: string;
  start: number;
  end: number;
  text: string;
  rrf_score: number;
  bm25_rank: number | null;
  bm25_score: number | null;
  dense_rank: number | null;
  dense_score: number | null;
  bm25_contribution: number;
  dense_contribution: number;
  primary_source: "both" | "bm25" | "dense";
}

export interface EvidenceRef {
  doc_id: string;
  doc_title: string;
  heading?: string;
  effective_date: string | null;
  page: number;
  start: number;
  end: number;
  text: string;
}

export interface ConflictItem {
  topic: string;
  unit: string;
  a_values: string[];
  b_values: string[];
  similarity: number;
  newer: "a" | "b" | null;
  resolution: string;
  a: EvidenceRef;
  b: EvidenceRef;
}

export interface QueryResponse {
  query: string;
  mode: "extractive" | "llm";
  model: string | null;
  answer: string;
  verdict: "grounded" | "partial" | "insufficient_evidence";
  claims: ClaimVerification[];
  exhibits: ExhibitItem[];
  conflicts: ConflictItem[];
  telemetry: {
    total_ms: number;
    retrieval_ms: number;
    docs_searched: number;
    chunks_retrieved: number;
    bm25_weight: number;
    dense_weight: number;
    rrf_k: number;
    embedder: string;
    cache_hit?: boolean;
    query_expanded?: boolean;
  };
}

export interface BenchmarkReport {
  total_cases: number;
  answerable_cases: number;
  unanswerable_cases: number;
  conflict_cases: number;
  configurations: {
    id: string;
    label: string;
    recall_at_3: number;
    mrr_at_5: number;
    citation_accuracy: number;
    hallucination_rate: number;
    conflict_recall: number;
    avg_latency_ms: number;
  }[];
}

export interface CompareResponse {
  doc_a: DocumentSummary;
  doc_b: DocumentSummary;
  similarities: { similarity: number; a: EvidenceRef; b: EvidenceRef }[];
  conflicts: ConflictItem[];
  unique_to_a: EvidenceRef[];
  unique_to_b: EvidenceRef[];
}

export interface AnalyticsResponse {
  corpus: {
    documents: number;
    chunks: number;
    vocabulary_size: number;
    embedder: string;
    llm_configured: boolean;
  };
  total_queries: number;
  avg_total_ms: number;
  avg_retrieval_ms: number;
  avg_chunks_retrieved: number;
  verdict_distribution: Record<string, number>;
  recent_queries: {
    id: number;
    query: string;
    mode: string;
    total_ms: number;
    retrieval_ms: number;
    docs_searched: number;
    chunks_retrieved: number;
    verdict: string;
    bm25_weight: number;
    dense_weight: number;
    created_at: string;
  }[];
}
