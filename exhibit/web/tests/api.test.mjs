import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const webRoot = path.resolve(import.meta.dirname, "..");

test("core Next.js pages and EvidenceTrace components exist", () => {
  const required = [
    "src/app/page.tsx",
    "src/app/workspace/page.tsx",
    "src/components/ResearchPanel.tsx",
    "src/components/SourceViewer.tsx",
    "src/components/ComparePanel.tsx",
    "src/components/AnalyticsPanel.tsx",
    "src/lib/api.ts",
    "src/lib/types.ts",
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(webRoot, rel)), `Missing ${rel}`);
  }
});

test("no hardcoded secrets or API keys in frontend source", () => {
  const srcDir = path.join(webRoot, "src");
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  for (const file of walk(srcDir)) {
    const content = fs.readFileSync(file, "utf8");
    assert.ok(!/AIza[0-9A-Za-z_-]{20,}/.test(content), `Potential Google API key in ${file}`);
    assert.ok(!/sk-[0-9A-Za-z]{20,}/.test(content), `Potential OpenAI API key in ${file}`);
  }
});
