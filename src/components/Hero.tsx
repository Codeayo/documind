import React from "react";
import { PERSONAL_INFO } from "@/data/portfolio";

interface HeroProps {
  onOpenResume: () => void;
}

export function Hero({ onOpenResume }: HeroProps) {
  return (
    <section
      id="top"
      aria-labelledby="main-title"
      style={{
        paddingBlockStart: "clamp(3rem, 7vw, 6rem)",
        paddingBlockEnd: "clamp(3rem, 6vw, 5rem)",
      }}
    >
      <div className="editorial-container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.75rem",
            marginBlockEnd: "1.5rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.78125rem",
            color: "var(--text-secondary)",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              paddingInline: "0.65rem",
              paddingBlock: "0.2rem",
              border: "1px solid var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <svg
              aria-hidden="true"
              width="8"
              height="8"
              viewBox="0 0 8 8"
              style={{ color: "var(--status-ok)" }}
            >
              <circle cx="4" cy="4" r="4" fill="currentColor" />
            </svg>
            <span>Open to Software Engineering Roles &amp; Internships</span>
          </span>

          <span aria-hidden="true" style={{ color: "var(--text-muted)" }}>
            ·
          </span>
          <span>{PERSONAL_INFO.location}</span>
          <span aria-hidden="true" style={{ color: "var(--text-muted)" }}>
            ·
          </span>
          <span>
            {PERSONAL_INFO.degree}, {PERSONAL_INFO.university}
          </span>
        </div>

        <h1
          id="main-title"
          tabIndex={-1}
          className="hero-title"
          style={{
            maxInlineSize: "19ch",
            marginBlockEnd: "1.35rem",
          }}
        >
          {PERSONAL_INFO.fullName}{" "}
          <span
            style={{
              fontWeight: 400,
              color: "var(--text-muted)",
              fontFamily: "var(--font-serif)",
              fontStyle: "italic",
            }}
          >
            ({PERSONAL_INFO.preferredName})
          </span>
          <span
            style={{
              display: "block",
              fontSize: "clamp(1.35rem, 1.1rem + 1.4vw, 2.35rem)",
              fontWeight: 500,
              color: "var(--text-secondary)",
              marginBlockStart: "0.5rem",
              letterSpacing: "-0.025em",
              lineHeight: 1.22,
            }}
          >
            {PERSONAL_INFO.heroHeadline}
          </span>
        </h1>

        <p
          style={{
            fontSize: "clamp(1.025rem, 0.96rem + 0.25vw, 1.175rem)",
            color: "var(--text-secondary)",
            maxInlineSize: "64ch",
            marginBlockEnd: "2rem",
            lineHeight: 1.68,
          }}
        >
          {PERSONAL_INFO.heroIntro}
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.75rem",
            marginBlockEnd: "3.25rem",
          }}
        >
          <a href="#projects" className="btn-primary">
            <span>Explore Featured Projects</span>
            <span aria-hidden="true">↓</span>
          </a>

          <button type="button" onClick={onOpenResume} className="btn-secondary">
            <span>View / Download Resume</span>
          </button>

          <a
            href={PERSONAL_INFO.github}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.92.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.05 11.05 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            <span>GitHub (@Codeayo)</span>
          </a>

          <a
            href={PERSONAL_INFO.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
          >
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
            </svg>
            <span>LinkedIn</span>
          </a>
        </div>

        {/* Swiss Specification Strip */}
        <dl
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(13.5rem, 1fr))",
            border: "1px solid var(--border-hairline)",
            backgroundColor: "var(--bg-elevated)",
          }}
        >
          {PERSONAL_INFO.quickStats.map((stat, idx) => (
            <div
              key={stat.label}
              style={{
                padding: "1.15rem 1.25rem",
                borderInlineEnd:
                  idx < PERSONAL_INFO.quickStats.length - 1
                    ? "1px solid var(--border-hairline)"
                    : "none",
                borderBlockEnd: "1px solid var(--border-hairline)",
              }}
            >
              <dt
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBlockEnd: "0.35rem",
                }}
              >
                {stat.label}
              </dt>
              <dd
                style={{
                  fontSize: "1.375rem",
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: "var(--text-primary)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
