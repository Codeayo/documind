"use client";

import React from "react";
import { PERSONAL_INFO } from "@/data/portfolio";

interface ResumeModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}

export function ResumeModal({ dialogRef }: ResumeModalProps) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="resume-dialog-title"
      className="editorial-dialog"
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          padding: "1rem 1.5rem",
          borderBlockEnd: "1px solid var(--border-hairline)",
          backgroundColor: "var(--bg-surface)",
          position: "sticky",
          insetBlockStart: 0,
        }}
      >
        <div>
          <h2 id="resume-dialog-title" style={{ fontSize: "1.05rem", fontWeight: 600 }}>
            Resume — {PERSONAL_INFO.fullName}
          </h2>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--text-muted)" }}>
            {PERSONAL_INFO.degree} · {PERSONAL_INFO.university} ({PERSONAL_INFO.graduation})
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <a
            href={PERSONAL_INFO.resumePath}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
            style={{ fontSize: "0.8125rem", paddingBlock: "0.35rem", minBlockSize: "2.15rem" }}
          >
            <span>Open Printable / PDF View</span>
            <span aria-hidden="true">↗</span>
          </a>

          <form method="dialog">
            <button
              type="submit"
              value="close"
              className="btn-secondary"
              style={{ fontSize: "0.8125rem", paddingBlock: "0.35rem", minBlockSize: "2.15rem" }}
            >
              Close
            </button>
          </form>
        </div>
      </div>

      <div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div>
          <h3 style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)" }}>
            Contact &amp; Credentials
          </h3>
          <p style={{ fontSize: "0.9rem", marginBlockStart: "0.25rem" }}>
            {PERSONAL_INFO.location} · {PERSONAL_INFO.phone} · {PERSONAL_INFO.email} · GPA: {PERSONAL_INFO.gpa}
          </p>
        </div>

        <div>
          <h3 style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)" }}>
            Professional Summary
          </h3>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBlockStart: "0.25rem" }}>
            Computer Science graduate with hands-on experience in root-cause troubleshooting across applications, Windows and Linux systems, networks, and databases. Experienced writing SQL, scripting in Python and PowerShell, and building and deploying REST API applications that sustained ~99% uptime during a live event. Methodical and accountable, with a habit of documenting resolutions so problems don&apos;t repeat.
          </p>
        </div>

        <div>
          <h3 style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", textTransform: "uppercase", color: "var(--text-muted)" }}>
            Selected Projects Summary
          </h3>
          <ul role="list" style={{ paddingInlineStart: "1.2rem", marginBlockStart: "0.35rem", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
            <li>
              <strong>Exhibit (Python, NumPy, BM25, LSA, RRF):</strong> Hybrid lexical + dense RAG engine with structure-aware chunking, claim verification, and dated conflict resolution.
            </li>
            <li>
              <strong>Event Judging Web Application (JS, Node.js, REST APIs, Render):</strong> Processed 500+ scores from 10+ judges at a live event (~99% uptime, &lt;300ms response time), replacing a 2–3 hour manual tally.
            </li>
            <li>
              <strong>DineQueue (Vue, Vite, Node.js, Express, SQLite):</strong> Automated waitlist promotion in &lt;3 seconds; normalized SQLite schema handling 10+ concurrent host calendars at 50+ reservations/min.
            </li>
            <li>
              <strong>College Admission Prediction Model (Python, pandas, NumPy, Scikit-learn):</strong> ~80% accuracy across 1,500+ U.S. institutions and 30+ features with top-3 signal attribution.
            </li>
          </ul>
        </div>
      </div>
    </dialog>
  );
}
