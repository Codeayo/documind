import React from "react";
import { SKILL_CATEGORIES } from "@/data/portfolio";

export function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-heading">
      <div className="editorial-container">
        <div className="section-grid">
          <div>
            <p className="section-index">
              <span>03</span>
              <span aria-hidden="true">—</span>
              <span>Capabilities</span>
            </p>
            <h2 id="skills-heading" className="section-heading" style={{ marginBlockStart: "0.5rem" }}>
              Technical Skills
            </h2>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--text-muted)",
                marginBlockStart: "0.75rem",
                lineHeight: 1.6,
              }}
            >
              Every technology listed below is backed by coursework, laboratory diagnostics, or project code in this repository and resume.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))",
              gap: "1.25rem",
            }}
          >
            {SKILL_CATEGORIES.map((category) => (
              <article
                key={category.id}
                aria-labelledby={`skill-cat-${category.id}`}
                className="editorial-card"
                style={{
                  padding: "1.35rem 1.5rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                    paddingBlockEnd: "0.65rem",
                    marginBlockEnd: "0.75rem",
                    borderBlockEnd: "1px solid var(--border-hairline)",
                  }}
                >
                  <h3
                    id={`skill-cat-${category.id}`}
                    style={{
                      fontSize: "1.05rem",
                      fontWeight: 600,
                    }}
                  >
                    {category.title}
                  </h3>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    {category.index}
                  </span>
                </div>

                <p
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-muted)",
                    marginBlockEnd: "1rem",
                  }}
                >
                  {category.summary}
                </p>

                <dl style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  {category.skills.map((skill) => (
                    <div
                      key={skill.name}
                      style={{
                        paddingBlockEnd: "0.55rem",
                        borderBlockEnd: "1px dashed var(--border-hairline)",
                      }}
                    >
                      <dt
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.8125rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {skill.name}
                      </dt>
                      <dd
                        style={{
                          fontSize: "0.8125rem",
                          color: "var(--text-secondary)",
                          marginBlockStart: "0.15rem",
                        }}
                      >
                        {skill.context}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
