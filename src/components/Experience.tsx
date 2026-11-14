"use client";

import React, { useState } from "react";
import { EXPERIENCE_ITEMS } from "@/data/portfolio";

export function Experience() {
  const [showPlaceholder, setShowPlaceholder] = useState(true);

  const visibleItems = EXPERIENCE_ITEMS.filter(
    (item) => item.type !== "placeholder" || showPlaceholder
  );

  return (
    <section id="experience" aria-labelledby="experience-heading">
      <div className="editorial-container">
        <div className="section-grid">
          <div>
            <p className="section-index">
              <span>04</span>
              <span aria-hidden="true">—</span>
              <span>Credentials &amp; Labs</span>
            </p>
            <h2 id="experience-heading" className="section-heading" style={{ marginBlockStart: "0.5rem" }}>
              Experience &amp; Education
            </h2>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--text-muted)",
                marginBlockStart: "0.75rem",
                lineHeight: 1.6,
              }}
            >
              Computer Science degree at Georgia State University paired with hands-on systems, networking, and database engineering coursework.
            </p>

            <div style={{ marginBlockStart: "1.25rem" }}>
              <button
                type="button"
                aria-pressed={showPlaceholder}
                onClick={() => setShowPlaceholder((prev) => !prev)}
                className="btn-secondary"
                style={{
                  fontSize: "0.75rem",
                  fontFamily: "var(--font-mono)",
                  paddingInline: "0.75rem",
                  paddingBlock: "0.35rem",
                  minBlockSize: "2rem",
                }}
              >
                {showPlaceholder ? "Hide Work Experience Placeholder" : "Show Work Experience Placeholder"}
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {visibleItems.map((item) => {
              const isPlaceholder = item.type === "placeholder";
              return (
                <article
                  key={item.id}
                  aria-labelledby={`exp-title-${item.id}`}
                  className="editorial-card"
                  style={{
                    padding: "clamp(1.25rem, 2.5vw, 1.75rem)",
                    borderStyle: isPlaceholder ? "dashed" : "solid",
                    opacity: isPlaceholder ? 0.85 : 1,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: "0.5rem",
                      marginBlockEnd: "0.4rem",
                    }}
                  >
                    <h3
                      id={`exp-title-${item.id}`}
                      style={{
                        fontSize: "1.125rem",
                        fontWeight: 600,
                      }}
                    >
                      {item.organization} —{" "}
                      <span style={{ fontWeight: 500, color: "var(--text-secondary)" }}>
                        {item.title}
                      </span>
                    </h3>

                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.78125rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {item.period} · {item.location}
                    </span>
                  </div>

                  <ul
                    role="list"
                    style={{
                      paddingInlineStart: "1.15rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.4rem",
                      marginBlock: "0.85rem 1rem",
                    }}
                  >
                    {item.highlights.map((bullet, idx) => (
                      <li key={idx} style={{ fontSize: "0.9125rem", color: "var(--text-secondary)" }}>
                        {bullet}
                      </li>
                    ))}
                  </ul>

                  <ul
                    role="list"
                    aria-label={`${item.title} focus areas`}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.4rem",
                      listStyle: "none",
                    }}
                  >
                    {item.technologies.map((tech) => (
                      <li key={tech} className="tech-chip">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
