import React from "react";
import { PERSONAL_INFO } from "@/data/portfolio";

export function Footer() {
  return (
    <footer
      style={{
        borderBlockStart: "1px solid var(--border-hairline)",
        paddingBlock: "2.25rem",
        backgroundColor: "var(--bg-surface)",
      }}
    >
      <div
        className="editorial-container"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          fontSize: "0.85rem",
          color: "var(--text-muted)",
        }}
      >
        <div>
          <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
            {PERSONAL_INFO.fullName} ({PERSONAL_INFO.preferredName})
          </strong>{" "}
          · {PERSONAL_INFO.location} · © {new Date().getFullYear()}
        </div>

        <ul
          role="list"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "1.25rem",
            listStyle: "none",
            fontFamily: "var(--font-mono)",
            fontSize: "0.78125rem",
          }}
        >
          <li>
            <a
              href={`mailto:${PERSONAL_INFO.email}`}
              style={{ color: "var(--text-secondary)", textDecoration: "none" }}
            >
              Email
            </a>
          </li>
          <li>
            <a
              href={PERSONAL_INFO.github}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--text-secondary)", textDecoration: "none" }}
            >
              GitHub
            </a>
          </li>
          <li>
            <a
              href={PERSONAL_INFO.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--text-secondary)", textDecoration: "none" }}
            >
              LinkedIn
            </a>
          </li>
          <li>
            <a
              href={PERSONAL_INFO.resumePath}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "var(--text-secondary)", textDecoration: "none" }}
            >
              Resume
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
