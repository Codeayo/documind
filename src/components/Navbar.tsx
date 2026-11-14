"use client";

import React, { useEffect } from "react";
import { PERSONAL_INFO } from "@/data/portfolio";

interface NavbarProps {
  onOpenResume: () => void;
}

export function Navbar({ onOpenResume }: NavbarProps) {
  useEffect(() => {
    const syncFromStorage = (event: StorageEvent) => {
      if (event.key === "color-scheme" || event.key === null) {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
        if (meta) {
          let stored: string | null = null;
          try {
            stored = localStorage.getItem("color-scheme");
          } catch {
            stored = null;
          }
          meta.content = stored ?? "light dark";
        }
      }
    };

    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, []);

  const handleToggleTheme = () => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const systemScheme = systemDark ? "dark" : "light";

    let stored: string | null = null;
    try {
      stored = localStorage.getItem("color-scheme");
    } catch {
      stored = null;
    }

    const currentMeta = meta?.content;
    const currentlyRendered =
      stored === "dark" || stored === "light"
        ? stored
        : currentMeta === "dark" || currentMeta === "light"
          ? currentMeta
          : systemScheme;

    const targetScheme = currentlyRendered === "dark" ? "light" : "dark";

    if (targetScheme === systemScheme) {
      try {
        localStorage.removeItem("color-scheme");
      } catch {
        // Ignore storage write errors in restricted browsing contexts
      }
      if (meta) meta.content = "light dark";
    } else {
      try {
        localStorage.setItem("color-scheme", targetScheme);
      } catch {
        // Ignore storage write errors in restricted browsing contexts
      }
      if (meta) meta.content = targetScheme;
    }
  };

  return (
    <header
      style={{
        position: "sticky",
        insetBlockStart: 0,
        zIndex: 40,
        backgroundColor: "color-mix(in oklab, var(--bg-canvas) 90%, transparent)",
        backdropFilter: "blur(10px)",
        borderBlockEnd: "1px solid var(--border-hairline)",
      }}
    >
      <a href="#main-title" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div
        className="editorial-container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          minBlockSize: "4rem",
          gap: "1rem",
          flexWrap: "wrap",
          paddingBlock: "0.5rem",
        }}
      >
        <a
          href="#top"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.65rem",
            textDecoration: "none",
            color: "var(--text-primary)",
            fontWeight: 600,
            fontSize: "0.9375rem",
            letterSpacing: "-0.02em",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minInlineSize: "1.85rem",
              minBlockSize: "1.85rem",
              border: "1px solid var(--border-strong)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.75rem",
              fontWeight: 600,
              backgroundColor: "var(--bg-surface)",
            }}
          >
            AO
          </span>
          <span>{PERSONAL_INFO.fullName}</span>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.75rem",
              color: "var(--text-muted)",
              fontWeight: 400,
            }}
          >
            / {PERSONAL_INFO.preferredName}
          </span>
        </a>

        <nav aria-label="Primary" style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <ul
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1.15rem",
              listStyle: "none",
              flexWrap: "wrap",
            }}
          >
            {[
              { href: "#top", label: "Home" },
              { href: "#about", label: "About" },
              { href: "#projects", label: "Projects" },
              { href: "#skills", label: "Skills" },
              { href: "#experience", label: "Experience" },
              { href: "#contact", label: "Contact" },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="nav-link-item"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    minBlockSize: "1.75rem",
                    fontSize: "0.875rem",
                    color: "var(--text-secondary)",
                    textDecoration: "none",
                    fontWeight: 500,
                  }}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
            <button
              type="button"
              onClick={onOpenResume}
              className="btn-secondary"
              style={{
                paddingInline: "0.8rem",
                paddingBlock: "0.35rem",
                minBlockSize: "2.15rem",
                fontSize: "0.8125rem",
                fontFamily: "var(--font-mono)",
              }}
            >
              <span>Resume</span>
              <span aria-hidden="true">↗</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="btn-secondary"
              style={{
                paddingInline: "0.65rem",
                paddingBlock: "0.35rem",
                minBlockSize: "2.15rem",
                minInlineSize: "2.15rem",
                fontSize: "0.8125rem",
              }}
            >
              <span className="theme-icon-light" style={{ alignItems: "center", gap: "0.35rem" }}>
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
                <span className="visually-hidden">Switch to dark theme</span>
              </span>

              <span className="theme-icon-dark" style={{ alignItems: "center", gap: "0.35rem" }}>
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
                <span className="visually-hidden">Switch to light theme</span>
              </span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
