# Ayomide (Ayo) Onafowokan — Developer Portfolio

An ultra-minimal Swiss editorial developer portfolio built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**, plus a zero-build standalone entry (`index.html`) for instant previewing.

## Project Structure

```text
ProjectResume/
├── exhibit/                  # Existing Python hybrid BM25 + LSA RAG engine (untouched)
│   └── exhibit/
│       ├── bm25.py
│       ├── chunking.py
│       ├── documents.py
│       ├── embeddings.py
│       ├── fusion.py
│       ├── grounding.py
│       ├── llm.py
│       └── text.py
├── public/
│   └── resume.html           # Printable / Save-as-PDF resume view
├── src/
│   ├── app/
│   │   ├── globals.css       # Design tokens, CSS cascade layers, light-dark() theming
│   │   ├── layout.tsx        # Root HTML metadata & FOUC-prevention script
│   │   └── page.tsx          # Portfolio page assembly
│   ├── components/
│   │   ├── Navbar.tsx        # Sticky editorial header, nav links, resume modal & theme toggle
│   │   ├── Hero.tsx          # Introduction, credentials, CTA links & telemetry strip
│   │   ├── About.tsx         # Computer Science background & engineering dossier
│   │   ├── Projects.tsx      # Exhibit interactive code/pipeline inspector + 4 project cards
│   │   ├── Skills.tsx        # 6 categorized technical skill blocks
│   │   ├── Experience.tsx    # Georgia State University CS degree & systems/network/DB labs
│   │   ├── ResumeModal.tsx   # Native <dialog> resume preview modal
│   │   ├── Contact.tsx       # Direct email, one-click clipboard copy & social links
│   │   └── Footer.tsx        # Minimal editorial footer
│   └── data/
│       └── portfolio.ts      # Single source of truth for all projects, skills & experience
├── index.html                # Zero-build standalone preview (identical UI & interactivity)
├── resume.html               # Root copy of printable resume for standalone preview
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Running the Portfolio

### Option A: Next.js Development / Static Export
```bash
npm install
npm run dev
# Open http://localhost:3000
```

To build a static production export (`out/`):
```bash
npm run build
```

### Option B: Instant Zero-Build Local Preview
You can also serve or open `index.html` directly without installing Node packages:
```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

## Updating Placeholders

All portfolio content lives in [`src/data/portfolio.ts`](./src/data/portfolio.ts):
- Replace `repoUrl` or `liveUrl` on any project in `PROJECTS` when direct repository or Render live demo links are ready.
- Update or remove the optional `internship-placeholder` entry in `EXPERIENCE_ITEMS` (or toggle it off directly in the Experience section UI).
