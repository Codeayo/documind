import React from "react";
import { PERSONAL_INFO } from "@/data/portfolio";

export function About() {
  return (
    <section id="about" aria-labelledby="about-heading">
      <div className="editorial-container">
        <div className="section-grid">
          <div>
            <p className="section-index">
              <span>01</span>
              <span aria-hidden="true">—</span>
              <span>Background</span>
            </p>
            <h2 id="about-heading" className="section-heading" style={{ marginBlockStart: "0.5rem" }}>
              About Me
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 22rem), 1fr))",
              gap: "2.25rem",
              alignItems: "start",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
              {PERSONAL_INFO.aboutParagraphs.map((paragraph, index) => (
                <p
                  key={index}
                  style={{
                    fontSize: "1rem",
                    color: "var(--text-secondary)",
                    lineHeight: 1.7,
                  }}
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <aside
              aria-label="Engineering dossier"
              className="editorial-card"
              style={{
                padding: "1.5rem",
              }}
            >
              <h3
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.78125rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--text-muted)",
                  marginBlockEnd: "1rem",
                  paddingBlockEnd: "0.65rem",
                  borderBlockEnd: "1px solid var(--border-hairline)",
                }}
              >
                Engineering Profile &amp; Focus
              </h3>

              <dl style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <div>
                  <dt
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Education
                  </dt>
                  <dd style={{ fontSize: "0.9375rem", fontWeight: 500 }}>
                    {PERSONAL_INFO.degree} · {PERSONAL_INFO.university} ({PERSONAL_INFO.graduation}, GPA{" "}
                    {PERSONAL_INFO.gpa})
                  </dd>
                </div>

                <div>
                  <dt
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Core Focus Areas
                  </dt>
                  <dd style={{ fontSize: "0.9375rem", color: "var(--text-secondary)" }}>
                    Full-Stack Web Engineering, REST API Design, Hybrid Information Retrieval (RAG), Relational Databases &amp; Systems Diagnostics
                  </dd>
                </div>

                <div>
                  <dt
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Operating Approach
                  </dt>
                  <dd style={{ fontSize: "0.9375rem", color: "var(--text-secondary)" }}>
                    Root-cause isolation across code, databases, OS (Linux/Windows), and network layers—backed by clear technical documentation so resolved issues stay resolved.
                  </dd>
                </div>

                <div>
                  <dt
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Location &amp; Contact
                  </dt>
                  <dd style={{ fontSize: "0.9375rem", color: "var(--text-secondary)" }}>
                    {PERSONAL_INFO.location} ·{" "}
                    <a
                      href={`mailto:${PERSONAL_INFO.email}`}
                      style={{ color: "var(--accent-primary)", textDecoration: "underline" }}
                    >
                      {PERSONAL_INFO.email}
                    </a>
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
