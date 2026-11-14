"use client";

import React, { useState } from "react";
import { PROJECTS, ProjectItem } from "@/data/portfolio";

function ProjectSchematic({ project }: { project: ProjectItem }) {
  if (project.visualType === "waitlist-queue") {
    return (
      <figure
        style={{
          border: "1px solid var(--border-hairline)",
          backgroundColor: "var(--bg-surface)",
          padding: "1.1rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
            color: "var(--text-muted)",
            marginBlockEnd: "0.75rem",
            paddingBlockEnd: "0.5rem",
            borderBlockEnd: "1px solid var(--border-hairline)",
          }}
        >
          <span>DINEQUEUE · CANCELLATION PROMOTION PIPELINE</span>
          <span>LATENCY &lt; 3.0s · 50+ RES/MIN</span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))",
            gap: "0.65rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
          }}
        >
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>01 · EVENT</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Slot Cancelled</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              Express Webhook / Handler
            </div>
          </div>
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>02 · SQLITE TRANSACTION</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Normalized Match</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              10+ Concurrent Host Calendars
            </div>
          </div>
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--status-ok)", fontSize: "0.68rem", fontWeight: 600 }}>✓ 03 · PROMOTED (&lt;3s)</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Waitlist → Confirmed</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              Zero Manual Rebooking
            </div>
          </div>
        </div>
        <figcaption
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "var(--text-muted)",
            marginBlockStart: "0.65rem",
          }}
        >
          Architecture flow: Vue/Vite client → Express cancellation service → normalized SQLite calendar transaction.
        </figcaption>
      </figure>
    );
  }

  if (project.visualType === "live-judging") {
    return (
      <figure
        style={{
          border: "1px solid var(--border-hairline)",
          backgroundColor: "var(--bg-surface)",
          padding: "1.1rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
            color: "var(--text-muted)",
            marginBlockEnd: "0.75rem",
            paddingBlockEnd: "0.5rem",
            borderBlockEnd: "1px solid var(--border-hairline)",
          }}
        >
          <span>LIVE EVENT TELEMETRY · RENDER DEPLOYMENT</span>
          <span>~99% UPTIME · &lt;300ms P95</span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))",
            gap: "0.65rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
          }}
        >
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>CONCURRENT CLIENTS</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>10+ Judges (20+ Users)</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              Mobile &amp; Desktop Rubrics
            </div>
          </div>
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>REST API LAYER</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Schema Validation</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              500+ Live Scores Validated
            </div>
          </div>
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--status-ok)", fontSize: "0.68rem", fontWeight: 600 }}>✓ LIVE LEADERBOARD</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Instant Aggregation</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              Replaced 2–3 hr Manual Tally
            </div>
          </div>
        </div>
        <figcaption
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "var(--text-muted)",
            marginBlockStart: "0.65rem",
          }}
        >
          Production scoring flow during live campus event on Render.
        </figcaption>
      </figure>
    );
  }

  if (project.visualType === "ml-pipeline") {
    return (
      <figure
        style={{
          border: "1px solid var(--border-hairline)",
          backgroundColor: "var(--bg-surface)",
          padding: "1.1rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
            color: "var(--text-muted)",
            marginBlockEnd: "0.75rem",
            paddingBlockEnd: "0.5rem",
            borderBlockEnd: "1px solid var(--border-hairline)",
          }}
        >
          <span>U.S. COLLEGE SCORECARD ML PIPELINE</span>
          <span>1,500+ INSTITUTIONS · ~80% ACCURACY</span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))",
            gap: "0.65rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
          }}
        >
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>INGEST &amp; CLEAN</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>pandas + NumPy</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              1,500+ Schools · 30+ Features
            </div>
          </div>
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>TRAINING &amp; EVAL</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Scikit-learn</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              ~80% Held-Out Test Accuracy
            </div>
          </div>
          <div style={{ padding: "0.65rem", border: "1px solid var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>INTERPRETABILITY</div>
            <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Top 3 Signals Isolated</div>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
              Feature-Importance Ranking
            </div>
          </div>
        </div>
        <figcaption
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "var(--text-muted)",
            marginBlockStart: "0.65rem",
          }}
        >
          Supervised learning &amp; feature attribution pipeline over U.S. College Scorecard records.
        </figcaption>
      </figure>
    );
  }

  return (
    <figure
      style={{
        border: "1px solid var(--border-hairline)",
        backgroundColor: "var(--bg-surface)",
        padding: "1.1rem",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "var(--font-mono)",
          fontSize: "0.72rem",
          color: "var(--text-muted)",
          marginBlockEnd: "0.75rem",
          paddingBlockEnd: "0.5rem",
          borderBlockEnd: "1px solid var(--border-hairline)",
        }}
      >
        <span>UNITY 2D · C# GAMEPLAY ARCHITECTURE</span>
        <span>STATE MACHINE &amp; COMBAT LOOP</span>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))",
          gap: "0.65rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.75rem",
        }}
      >
        <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
          <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>PLAYER CONTROLLER</div>
          <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>2D Kinematics &amp; Melee</div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
            Frame-Timed Hitbox / Hurtbox
          </div>
        </div>
        <div style={{ padding: "0.65rem", border: "1px solid var(--border-hairline)", backgroundColor: "var(--bg-elevated)" }}>
          <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>ENEMY AI FSM</div>
          <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Patrol → Chase → Attack</div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
            Raycast &amp; Proximity Detection
          </div>
        </div>
        <div style={{ padding: "0.65rem", border: "1px solid var(--border-strong)", backgroundColor: "var(--bg-elevated)" }}>
          <div style={{ color: "var(--text-muted)", fontSize: "0.68rem" }}>PROGRESSION</div>
          <div style={{ fontWeight: 600, marginBlockStart: "0.2rem" }}>Multi-Stage Narrative</div>
          <div style={{ color: "var(--text-secondary)", fontSize: "0.7rem", marginBlockStart: "0.2rem" }}>
            Scene &amp; Checkpoint Triggers
          </div>
        </div>
      </div>
      <figcaption
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          color: "var(--text-muted)",
          marginBlockStart: "0.65rem",
        }}
      >
        Core C# gameplay systems in Vengeance of the Fallen Knight.
      </figcaption>
    </figure>
  );
}

export function Projects() {
  const featuredProject = PROJECTS[0];
  const secondaryProjects = PROJECTS.slice(1);
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);

  const activeModule = featuredProject.architectureModules?.[activeModuleIndex];

  return (
    <section id="projects" aria-labelledby="projects-heading">
      <div className="editorial-container">
        <div className="section-grid">
          <div>
            <p className="section-index">
              <span>02</span>
              <span aria-hidden="true">—</span>
              <span>Selected Work</span>
            </p>
            <h2 id="projects-heading" className="section-heading" style={{ marginBlockStart: "0.5rem" }}>
              Featured Projects
            </h2>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--text-muted)",
                marginBlockStart: "0.75rem",
                lineHeight: 1.6,
              }}
            >
              Documented directly from workspace source code (<code>exhibit/exhibit/</code>) and production deployments.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
            {/* Flagship Featured Project: Exhibit */}
            <article
              aria-labelledby={`project-title-${featuredProject.id}`}
              className="editorial-card"
              style={{
                padding: "clamp(1.35rem, 3vw, 2.25rem)",
                borderWidth: "1px",
                borderColor: "var(--border-strong)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  paddingBlockEnd: "1rem",
                  borderBlockEnd: "1px solid var(--border-hairline)",
                  marginBlockEnd: "1.25rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      padding: "0.15rem 0.5rem",
                      backgroundColor: "var(--text-primary)",
                      color: "var(--bg-canvas)",
                      fontWeight: 600,
                    }}
                  >
                    FEATURED ARCHITECTURE · {featuredProject.index}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.78125rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    {featuredProject.category}
                  </span>
                </div>

                {featuredProject.localPath && (
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                      backgroundColor: "var(--bg-surface)",
                      padding: "0.2rem 0.6rem",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    Workspace Path: <code>{featuredProject.localPath}</code>
                  </span>
                )}
              </div>

              <h3
                id={`project-title-${featuredProject.id}`}
                style={{
                  fontSize: "clamp(1.4rem, 1.15rem + 0.9vw, 1.95rem)",
                  fontWeight: 600,
                  marginBlockEnd: "0.35rem",
                }}
              >
                {featuredProject.name} —{" "}
                <span style={{ fontWeight: 400, color: "var(--text-secondary)" }}>
                  {featuredProject.tagline}
                </span>
              </h3>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))",
                  gap: "1.5rem",
                  marginBlock: "1.25rem",
                }}
              >
                <div>
                  <h4
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      color: "var(--text-muted)",
                      marginBlockEnd: "0.4rem",
                    }}
                  >
                    Technical Problem Solved
                  </h4>
                  <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)" }}>
                    {featuredProject.problemSolved}
                  </p>
                </div>

                <div>
                  <h4
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.75rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      color: "var(--text-muted)",
                      marginBlockEnd: "0.4rem",
                    }}
                  >
                    System Overview
                  </h4>
                  <p style={{ fontSize: "0.9375rem", color: "var(--text-secondary)" }}>
                    {featuredProject.description}
                  </p>
                </div>
              </div>

              {/* Metrics Strip */}
              <dl
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))",
                  gap: "0.75rem",
                  padding: "0.95rem 1.1rem",
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-hairline)",
                  marginBlockEnd: "1.5rem",
                }}
              >
                {featuredProject.metrics.map((m) => (
                  <div key={m.label}>
                    <dt
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.7rem",
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                      }}
                    >
                      {m.label}
                    </dt>
                    <dd
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        marginBlockStart: "0.15rem",
                      }}
                    >
                      {m.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* Interactive Exhibit Pipeline & Source Code Inspector */}
              {featuredProject.architectureModules && (
                <div
                  style={{
                    border: "1px solid var(--border-hairline)",
                    backgroundColor: "var(--bg-surface)",
                    padding: "1.15rem",
                    marginBlockEnd: "1.5rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.75rem",
                      marginBlockEnd: "0.9rem",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                      }}
                    >
                      Interactive Pipeline &amp; Source Inspector (./exhibit/exhibit/*.py)
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.72rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      Select a stage to inspect implementation
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Exhibit architecture modules"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(11.5rem, 1fr))",
                      gap: "0.5rem",
                      marginBlockEnd: "1rem",
                    }}
                  >
                    {featuredProject.architectureModules.map((mod, idx) => {
                      const isSelected = idx === activeModuleIndex;
                      return (
                        <button
                          key={mod.module}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setActiveModuleIndex(idx)}
                          style={{
                            textAlign: "start",
                            padding: "0.65rem 0.8rem",
                            border: isSelected
                              ? "1px solid var(--text-primary)"
                              : "1px solid var(--border-hairline)",
                            backgroundColor: isSelected ? "var(--bg-elevated)" : "transparent",
                            color: "var(--text-primary)",
                            cursor: "pointer",
                          }}
                        >
                          <div
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.72rem",
                              color: isSelected ? "var(--accent-primary)" : "var(--text-muted)",
                              fontWeight: 600,
                            }}
                          >
                            0{idx + 1} · {mod.module}
                          </div>
                          <div
                            style={{
                              fontSize: "0.8125rem",
                              fontWeight: isSelected ? 600 : 500,
                              marginBlockStart: "0.2rem",
                            }}
                          >
                            {mod.title}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeModule && (
                    <figure>
                      <figcaption
                        id="exhibit-code-caption"
                        style={{
                          fontSize: "0.85rem",
                          color: "var(--text-secondary)",
                          marginBlockEnd: "0.65rem",
                        }}
                      >
                        <strong>{activeModule.module}:</strong> {activeModule.summary}
                      </figcaption>
                      <pre
                        className="code-surface"
                        role="region"
                        aria-labelledby="exhibit-code-caption"
                        tabIndex={0}
                      >
                        <code>{activeModule.snippet}</code>
                      </pre>
                    </figure>
                  )}
                </div>
              )}

              {/* Key Technical Contributions */}
              <h4
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  marginBlockEnd: "0.65rem",
                }}
              >
                Key Technical Contributions
              </h4>
              <ul
                role="list"
                style={{
                  paddingInlineStart: "1.2rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                  marginBlockEnd: "1.5rem",
                }}
              >
                {featuredProject.contributions.map((bullet, i) => (
                  <li key={i} style={{ fontSize: "0.9375rem", color: "var(--text-secondary)" }}>
                    {bullet}
                  </li>
                ))}
              </ul>

              {/* Technologies & Links Footer */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  paddingBlockStart: "1.1rem",
                  borderBlockStart: "1px solid var(--border-hairline)",
                }}
              >
                <ul
                  role="list"
                  aria-label={`${featuredProject.name} technologies`}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.45rem",
                    listStyle: "none",
                  }}
                >
                  {featuredProject.technologies.map((tech) => (
                    <li key={tech} className="tech-chip">
                      {tech}
                    </li>
                  ))}
                </ul>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem" }}>
                  <a
                    href={featuredProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{ fontSize: "0.8125rem", paddingBlock: "0.4rem", minBlockSize: "2.25rem" }}
                  >
                    <span>View {featuredProject.name} on GitHub</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
            </article>

            {/* Secondary Featured Projects Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 24rem), 1fr))",
                gap: "1.75rem",
              }}
            >
              {secondaryProjects.map((project) => (
                <article
                  key={project.id}
                  aria-labelledby={`project-title-${project.id}`}
                  className="editorial-card"
                  style={{
                    padding: "clamp(1.25rem, 2.5vw, 1.75rem)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "1.25rem",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                        marginBlockEnd: "0.75rem",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.75rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      <span>PROJECT {project.index}</span>
                      <span>{project.category}</span>
                    </div>

                    <h3
                      id={`project-title-${project.id}`}
                      style={{
                        fontSize: "1.3rem",
                        fontWeight: 600,
                        marginBlockEnd: "0.35rem",
                      }}
                    >
                      {project.name}
                    </h3>

                    <p
                      style={{
                        fontSize: "0.9125rem",
                        fontWeight: 500,
                        color: "var(--text-primary)",
                        marginBlockEnd: "0.85rem",
                      }}
                    >
                      {project.tagline}
                    </p>

                    <div style={{ marginBlockEnd: "1rem" }}>
                      <ProjectSchematic project={project} />
                    </div>

                    <p
                      style={{
                        fontSize: "0.9rem",
                        color: "var(--text-secondary)",
                        marginBlockEnd: "0.95rem",
                      }}
                    >
                      {project.description}
                    </p>

                    <h4
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.72rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: "var(--text-muted)",
                        marginBlockEnd: "0.45rem",
                      }}
                    >
                      Key Technical Contributions
                    </h4>
                    <ul
                      role="list"
                      style={{
                        paddingInlineStart: "1.15rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.4rem",
                        marginBlockEnd: "1.1rem",
                      }}
                    >
                      {project.contributions.map((item, idx) => (
                        <li key={idx} style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <ul
                      role="list"
                      aria-label={`${project.name} technologies`}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.4rem",
                        listStyle: "none",
                        marginBlockEnd: "1rem",
                      }}
                    >
                      {project.technologies.map((tech) => (
                        <li key={tech} className="tech-chip">
                          {tech}
                        </li>
                      ))}
                    </ul>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        paddingBlockStart: "0.9rem",
                        borderBlockStart: "1px solid var(--border-hairline)",
                      }}
                    >
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary"
                        style={{
                          fontSize: "0.8125rem",
                          paddingInline: "0.85rem",
                          paddingBlock: "0.35rem",
                          minBlockSize: "2.15rem",
                        }}
                      >
                        <span>GitHub Repo ({project.name})</span>
                        <span aria-hidden="true">↗</span>
                      </a>

                      {project.liveNote && (
                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.72rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          {project.liveNote}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
