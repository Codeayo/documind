import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DocuMind — EvidenceTrace Document Intelligence",
  description:
    "Hybrid BM25 + Dense Vector RAG with claim-level citation verification, cross-document conflict detection, and retrieval transparency.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased transition-colors duration-150">
        {children}
      </body>
    </html>
  );
}
