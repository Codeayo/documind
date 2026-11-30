import type {
  AnalyticsResponse,
  BenchmarkReport,
  CompareResponse,
  DocumentDetail,
  DocumentSummary,
  DocumentSummaryReport,
  QueryResponse,
} from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) message = String(body.detail);
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listCollections: () => request<{ collections: string[] }>("/api/collections"),
  listDocuments: (collection?: string) =>
    request<{ documents: DocumentSummary[] }>(
      collection && collection !== "all"
        ? `/api/documents?collection=${encodeURIComponent(collection)}`
        : "/api/documents"
    ),
  getDocument: (id: string) => request<DocumentDetail>(`/api/documents/${encodeURIComponent(id)}`),
  summarizeDocument: (id: string) =>
    request<DocumentSummaryReport>(`/api/documents/${encodeURIComponent(id)}/summary`),
  uploadDocument: (file: File, collection = "default") => {
    const form = new FormData();
    form.append("file", file);
    form.append("collection", collection);
    return request<{ document: DocumentSummary }>("/api/documents/upload", {
      method: "POST",
      body: form,
    });
  },
  seedSamples: () => request<{ seeded: number; documents: DocumentSummary[] }>("/api/documents/seed", { method: "POST" }),
  deleteDocument: (id: string) =>
    request<{ deleted: string }>(`/api/documents/${encodeURIComponent(id)}`, { method: "DELETE" }),
  query: (payload: {
    query: string;
    top_k: number;
    bm25_weight: number;
    dense_weight: number;
    collection?: string;
    use_expansion?: boolean;
  }) =>
    request<QueryResponse>("/api/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  compare: (doc_id_a: string, doc_id_b: string) =>
    request<CompareResponse>("/api/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ doc_id_a, doc_id_b }),
    }),
  analytics: () => request<AnalyticsResponse>("/api/analytics"),
  benchmark: () => request<BenchmarkReport>("/api/eval/benchmark"),
};
