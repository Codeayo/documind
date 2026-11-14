"use client";

import React, { useState } from "react";
import { PERSONAL_INFO } from "@/data/portfolio";

export function Contact() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PERSONAL_INFO.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback if clipboard API is unavailable
      window.location.href = `mailto:${PERSONAL_INFO.email}`;
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-heading">
      <div className="editorial-container">
        <div className="section-grid">
          <div>
            <p className="section-index">
              <span>05</span>
              <span aria-hidden="true">—</span>
              <span>Get in Touch</span>
            </p>
            <h2 id="contact-heading" className="section-heading" style={{ marginBlockStart: "0.5rem" }}>
              Contact
            </h2>
          </div>

          <div
            className="editorial-card"
            style={{
              padding: "clamp(1.5rem, 3.5vw, 2.5rem)",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.75rem",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--text-muted)",
                marginBlockEnd: "0.65rem",
              }}
            >
              Software Engineering · Backend · Full-Stack · Systems
            </p>

            <h3
              style={{
                fontSize: "clamp(1.35rem, 1.1rem + 1vw, 2rem)",
                fontWeight: 600,
                marginBlockEnd: "0.85rem",
                maxInlineSize: "34ch",
              }}
            >
              Interested in collaborating or discussing software engineering opportunities?
            </h3>

            <p
              style={{
                fontSize: "1rem",
                color: "var(--text-secondary)",
                marginBlockEnd: "1.75rem",
                maxInlineSize: "60ch",
              }}
            >
              I graduated with my B.S. in Computer Science from Georgia State University in May 2026 and am based in Atlanta, GA. Reach out directly by email or connect on GitHub and LinkedIn.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              <a href={`mailto:${PERSONAL_INFO.email}`} className="btn-primary">
                <span>Email {PERSONAL_INFO.email}</span>
                <span aria-hidden="true">→</span>
              </a>

              <button type="button" onClick={handleCopyEmail} className="btn-secondary">
                <span>{copied ? "✓ Email Copied" : "Copy Email Address"}</span>
              </button>

              <a
                href={PERSONAL_INFO.github}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                <span>GitHub (@Codeayo)</span>
                <span aria-hidden="true">↗</span>
              </a>

              <a
                href={PERSONAL_INFO.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                <span>LinkedIn</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

            <div
              aria-live="polite"
              aria-atomic="true"
              className="visually-hidden"
            >
              {copied ? `Copied ${PERSONAL_INFO.email} to clipboard.` : ""}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
