export interface ProjectMetric {
  label: string;
  value: string;
}

export interface CodeExcerpt {
  module: string;
  title: string;
  summary: string;
  snippet: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  name: string;
  tagline: string;
  category: string;
  featured?: boolean;
  problemSolved: string;
  description: string;
  contributions: string[];
  technologies: string[];
  metrics: ProjectMetric[];
  repoUrl: string;
  repoNote?: string;
  liveUrl?: string;
  liveNote?: string;
  localPath?: string;
  architectureModules?: CodeExcerpt[];
  visualType: "rag-engine" | "waitlist-queue" | "live-judging" | "ml-pipeline" | "unity-game";
}

export interface SkillCategory {
  id: string;
  index: string;
  title: string;
  summary: string;
  skills: {
    name: string;
    context: string;
  }[];
}

export interface ExperienceItem {
  id: string;
  period: string;
  title: string;
  organization: string;
  location: string;
  type: "education" | "technical-lab" | "placeholder";
  technologies: string[];
  highlights: string[];
}

export const PERSONAL_INFO = {
  fullName: "Ayomide Onafowokan",
  preferredName: "Ayo",
  roleTitle: "Software Engineer & Computer Science Graduate",
  location: "Atlanta, Georgia",
  university: "Georgia State University",
  degree: "B.S. in Computer Science",
  graduation: "May 2026",
  gpa: "3.49",
  email: "onafowokanayomide@gmail.com",
  phone: "770-685-0464",
  github: "https://github.com/Codeayo",
  githubHandle: "github.com/Codeayo",
  linkedin: "https://linkedin.com/in/ayomide-onafowokan",
  linkedinHandle: "linkedin.com/in/ayomide-onafowokan",
  resumePath: "/resume.html",
  heroHeadline:
    "Building reliable backend services, hybrid retrieval systems, and full-stack web applications.",
  heroIntro:
    "I’m Ayo—a Computer Science graduate from Georgia State University (B.S. CS, 3.49 GPA) based in Atlanta. I build software from first principles: from a zero-dependency hybrid BM25 + LSA retrieval and claim-verification engine in Python to real-time Node.js REST APIs that sustained ~99% uptime under live event load.",
  aboutParagraphs: [
    "My foundation in Computer Science at Georgia State University trained me to look beneath abstractions—whether that means implementing Okapi BM25 and truncated-SVD dense embeddings from scratch in Python, normalizing concurrent SQLite schemas, or inspecting packet captures in Wireshark to isolate network misconfigurations.",
    "Across languages including Python, JavaScript, SQL, C++, Java, and C#, I gravitate toward engineering problems where correctness and latency are measurable: replacing a 2–3 hour manual event scoring process with a sub-300ms real-time platform, promoting waitlisted guests in under 3 seconds in DineQueue, and verifying generated claims against source exhibits down to exact numeric units.",
    "I approach software development methodically—diagnosing root causes across application code, Linux/Windows systems, databases, and networks, and documenting resolutions clearly so issues don't repeat.",
  ],
  quickStats: [
    { value: "B.S. CS", label: "Georgia State Univ. · 3.49 GPA" },
    { value: "~99%", label: "Live API Uptime (<300ms latency)" },
    { value: "< 3s", label: "Automated Waitlist Promotion" },
    { value: "8 Modules", label: "Hybrid RAG & Grounding Engine" },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: "exhibit",
    index: "01",
    name: "Exhibit",
    tagline: "Hybrid BM25 + Dense LSA Retrieval, Claim Verification & Conflict Detection Engine",
    category: "Information Retrieval · RAG Architecture · Python",
    featured: true,
    problemSolved:
      "Pure vector search fails on exact identifiers (e.g., error code BL-4011 or v2.3.1), rare proper nouns, and exact figures—while black-box LLM RAG pipelines hallucinate numbers or silently ignore contradictions when newer policy documents supersede older ones.",
    description:
      "An offline-capable, explainable retrieval and grounding engine implemented from first principles in Python. Exhibit pairs a from-scratch Okapi BM25 inverted index with a hashed Latent Semantic Analysis (LSA) dense retriever, merges rankings via Reciprocal Rank Fusion (RRF), chunks documents along Markdown/PDF section boundaries with exact character offsets, and verifies every claim's topical recall and numeric consistency across dated sources.",
    contributions: [
      "Implemented Okapi BM25 from scratch (`bm25.py`) over an inverted index with Lucene-style non-negative IDF (k1=1.4, b=0.72) paired with a custom deterministic tokenizer and conservative suffix stemmer (`text.py`) that preserves compound identifiers (`BL-4011`, `v2.3.1`) while indexing expanded sub-tokens.",
      "Built an offline dense retriever (`HashedLSAEmbedder` in `embeddings.py`) that projects words, word bigrams, and 3/4/5-character n-grams into a 4,096-dimensional CRC32-hashed feature space with sublinear TF-IDF weighting and rank-96 truncated SVD (`np.linalg.svd`), plus pluggable `sentence-transformers/all-MiniLM-L6-v2` neural embeddings.",
      "Implemented Reciprocal Rank Fusion (`fusion.py`, k=60) following Cormack et al. (2009) to fuse unbounded BM25 scores with cosine similarity rankings without score calibration, tracking per-retriever rank and score contributions.",
      "Engineered structure-aware document loading and chunking (`documents.py`, `chunking.py`) supporting Markdown, text, and PDF (`pypdf` with 1-based page offset mapping), YAML front-matter `effective_date` extraction, heading-path preservation (`Section > Subsection`), and 1-sentence boundary overlap.",
      "Designed transparent grounding & cross-document conflict detection (`grounding.py`, `llm.py`) using IDF-weighted topical recall, unit-normalized quantity comparison (`extract_quantities`), and weighted Jaccard conflict resolution that flags when two sources disagree on a quantity and identifies the newer document by `effective_date`.",
    ],
    technologies: [
      "Python",
      "NumPy (Truncated SVD / LSA)",
      "Okapi BM25",
      "Reciprocal Rank Fusion (RRF)",
      "Sentence-Transformers",
      "pypdf",
      "Gemini / OpenAI REST Verification",
    ],
    metrics: [
      { label: "Sparse + Dense", value: "BM25 + 4096-d Hashed LSA" },
      { label: "Rank Fusion", value: "RRF (k = 60)" },
      { label: "Chunk Window", value: "110–170 Words + 1-Sent Overlap" },
      { label: "Verification", value: "IDF Recall + Unit-Normalized Numbers" },
    ],
    repoUrl: "https://github.com/Codeayo",
    repoNote: "Workspace source: ./exhibit/exhibit/ · GitHub profile (replace with direct repo URL when published)",
    localPath: "exhibit/exhibit/",
    visualType: "rag-engine",
    architectureModules: [
      {
        module: "bm25.py & text.py",
        title: "Lexical Inverted Index & Identifier-Aware Tokenizer",
        summary:
          "Preserves compound codes like BL-4011 and v2.3.1 intact while indexing stemmed sub-parts, scoring documents with Lucene non-negative IDF.",
        snippet: `class BM25Index:
    def __init__(self, k1: float = 1.4, b: float = 0.72) -> None:
        self.k1, self.b = k1, b
        # Lucene-style non-negative IDF over inverted index postings
        self.idf = {
            term: math.log(1 + (n - len(plist) + 0.5) / (len(plist) + 0.5))
            for term, plist in self.postings.items()
        }`,
      },
      {
        module: "embeddings.py",
        title: "Hashed LSA Dense Embedder (4096-dim → Rank-96 SVD)",
        summary:
          "Maps words (1.0x), bigrams (0.6x), and 3–5 char n-grams (0.35x) via CRC32 hashing, applies sublinear TF-IDF, and projects onto top SVD components.",
        snippet: `class HashedLSAEmbedder:
    def __init__(self, dim: int = 4096, rank: int = 96, char_ngrams=(3, 4, 5)):
        self.weights = {"word": 1.0, "bigram": 0.6, "char": 0.35}
    def fit(self, texts: Sequence[str]) -> None:
        x = _l2_normalize(x * self.idf)
        _, _, vt = np.linalg.svd(x, full_matrices=False)
        self.components = vt[:rank].astype(np.float32)`,
      },
      {
        module: "fusion.py & chunking.py",
        title: "Reciprocal Rank Fusion & Structure-Aware Chunker",
        summary:
          "Combines sparse and dense rank lists without calibration (score = Σ w_r / (k + rank_r)) over section-bounded chunks with character offsets.",
        snippet: `def reciprocal_rank_fusion(rankings, *, k: int = 60, weights=None) -> list[FusedHit]:
    for name, ranking in rankings.items():
        w = weights.get(name, 1.0)
        for rank, (idx, raw) in enumerate(ranking, start=1):
            share = w / (k + rank)
            hit.score += share`,
      },
      {
        module: "grounding.py & documents.py",
        title: "Numeric Fact-Checking & Temporal Conflict Detection",
        summary:
          "Extracts normalized quantities ($, %, days, ms, GB), checks claim support, and resolves cross-document contradictions using effective dates.",
        snippet: `def support(claim: str, evidence: str, idf: IdfFn, *, context: str = "") -> Support:
    coverage = weighted_recall(topical_terms(claim), ev_terms, idf)
    numeric = compare_quantities(extract_quantities(claim), extract_quantities(evidence))
    if numeric.contradicts:
        relation = "contradicts" if coverage >= 0.45 else "related"`,
      },
    ],
  },
  {
    id: "dinequeue",
    index: "02",
    name: "DineQueue",
    tagline: "Automated Restaurant Waitlist & High-Throughput Reservation Engine",
    category: "Full-Stack Web Application · Relational Schema Design",
    problemSolved:
      "When restaurant reservations are cancelled during peak service, hosts lose time manually calling or rebooking waitlisted guests, leading to empty tables and scheduling bottlenecks across concurrent host calendars.",
    description:
      "A full-stack reservation and waitlist management platform built with Vue, Vite, Node.js, Express, and SQLite. DineQueue automates waitlist promotion upon cancellation and coordinates concurrent host calendars over a normalized relational database schema.",
    contributions: [
      "Architected an automated cancellation-handler service in Node.js and Express that promotes waitlisted users into open slots in under 3 seconds, removing the manual rebooking step entirely.",
      "Designed a normalized SQLite relational schema supporting 10+ concurrent host calendars at 50+ reservations/minute throughput in local benchmarks.",
      "Built a responsive Vue and Vite frontend interface for real-time queue status updates, reservation creation, and host calendar coordination.",
    ],
    technologies: ["Vue", "Vite", "Node.js", "Express", "SQLite", "JavaScript", "REST APIs", "SQL"],
    metrics: [
      { label: "Waitlist Promotion", value: "< 3 seconds" },
      { label: "Benchmark Throughput", value: "50+ reservations / min" },
      { label: "Concurrency", value: "10+ Host Calendars" },
    ],
    repoUrl: "https://github.com/Codeayo",
    repoNote: "GitHub profile link (replace with direct DineQueue repo URL if public)",
    liveUrl: "",
    liveNote: "[Placeholder: Add live demo URL if deployed]",
    visualType: "waitlist-queue",
  },
  {
    id: "event-judging",
    index: "03",
    name: "Event Judging Web Application",
    tagline: "Real-Time Live Event Scoring Platform with Validated REST APIs",
    category: "Full-Stack Web Application · Production Deployment",
    problemSolved:
      "Live campus competitions relied on paper scorecards and manual spreadsheet tallying that took 2–3 hours after judging ended and was prone to transcription delays.",
    description:
      "A full-stack real-time event judging and scoring web application built with JavaScript, Node.js, and REST APIs, and deployed to production on Render for a live campus event.",
    contributions: [
      "Built and deployed a real-time scoring platform that processed 500+ scores from 10+ judges at a live campus event, replacing a manual tallying workflow that previously took 2–3 hours.",
      "Designed validated REST APIs that sustained ~99% uptime with sub-300ms response times during live judging with 20+ concurrent users.",
      "Engineered a responsive frontend for judges on mobile and desktop devices and managed cloud deployment on Render.",
    ],
    technologies: ["JavaScript", "Node.js", "REST APIs", "HTML5", "CSS3", "Render", "Data Validation"],
    metrics: [
      { label: "Live Scores Processed", value: "500+ Scores (10+ Judges)" },
      { label: "Production Reliability", value: "~99% Uptime (<300ms)" },
      { label: "Workflow Savings", value: "2–3 hrs → Instant Tally" },
    ],
    repoUrl: "https://github.com/Codeayo",
    repoNote: "GitHub profile link (replace with direct repo URL)",
    liveUrl: "",
    liveNote: "[Placeholder: Add Render deployment URL]",
    visualType: "live-judging",
  },
  {
    id: "college-admission-ml",
    index: "04",
    name: "College Admission Prediction Model",
    tagline: "End-to-End Machine Learning Pipeline on the U.S. College Scorecard Dataset",
    category: "Machine Learning · Data Engineering · Python",
    problemSolved:
      "Evaluating admissions competitiveness across thousands of U.S. institutions requires cleaning heterogeneous institutional metrics and isolating which features carry genuine predictive signal.",
    description:
      "An end-to-end supervised machine learning pipeline built in Python with pandas, NumPy, and Scikit-learn to model and predict admission outcomes across the U.S. Department of Education College Scorecard dataset.",
    contributions: [
      "Engineered a complete data preprocessing, feature selection, and model evaluation pipeline across 1,500+ U.S. institutions and 30+ institutional features.",
      "Achieved ~80% predictive accuracy on held-out evaluation data using Scikit-learn estimators.",
      "Conducted systematic feature-importance analysis to isolate the top 3 institutional signals driving admission predictions.",
    ],
    technologies: ["Python", "Scikit-learn", "pandas", "NumPy", "Feature Engineering", "Model Evaluation"],
    metrics: [
      { label: "Dataset Scale", value: "1,500+ Institutions" },
      { label: "Feature Space", value: "30+ Scorecard Features" },
      { label: "Held-Out Accuracy", value: "~80% Accuracy" },
    ],
    repoUrl: "https://github.com/Codeayo",
    repoNote: "GitHub profile link (replace with direct repo URL)",
    visualType: "ml-pipeline",
  },
  {
    id: "vengeance-fallen-knight",
    index: "05",
    name: "Vengeance of the Fallen Knight",
    tagline: "2D Story-Driven Action Game with Custom Combat & Enemy AI",
    category: "Game Development · Systems Programming · Unity & C#",
    problemSolved:
      "Building responsive 2D melee action requires tight coupling between input state machines, hitbox/hurtbox frame timing, enemy patrol/aggro AI behaviors, and level progression triggers.",
    description:
      "A 2D story-driven action platformer developed in Unity and C#, featuring custom player movement physics, melee combat mechanics, autonomous enemy AI routines, and multi-stage level progression.",
    contributions: [
      "Programmed responsive 2D player movement, state transitions, and melee combat mechanics in C# within the Unity engine.",
      "Implemented enemy AI behavior loops (patrol, detection, pursuit, and attack states) and collision-driven health/damage systems.",
      "Structured multi-level progression and narrative checkpoints across story-driven stages.",
    ],
    technologies: ["C#", "Unity", "2D Physics & Colliders", "State Machines", "Enemy AI", "Level Design"],
    metrics: [
      { label: "Engine & Language", value: "Unity · C#" },
      { label: "Core Systems", value: "Movement, Combat & Enemy AI" },
      { label: "Structure", value: "Story-Driven Level Progression" },
    ],
    repoUrl: "https://github.com/Codeayo",
    repoNote: "GitHub profile link (replace with direct repo URL)",
    visualType: "unity-game",
  },
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "languages",
    index: "01",
    title: "Programming Languages",
    summary: "Core languages used across backend services, retrieval engines, scripting, and coursework.",
    skills: [
      { name: "Python", context: "Hybrid RAG engine (Exhibit), Scikit-learn ML pipelines, automation scripting" },
      { name: "JavaScript", context: "Full-stack Node.js/Express APIs, Vue frontend, real-time event scoring" },
      { name: "SQL", context: "Relational schema design, SQLite normalization, data validation queries" },
      { name: "C++", context: "Data structures, algorithms, and systems programming coursework" },
      { name: "Java", context: "Object-oriented software design and academic coursework" },
      { name: "C#", context: "Gameplay systems, state machines, and enemy AI in Unity" },
      { name: "PowerShell", context: "Windows system administration and diagnostic scripting" },
      { name: "HTML & CSS", context: "Semantic markup, responsive layouts, accessible web interfaces" },
    ],
  },
  {
    id: "frontend",
    index: "02",
    title: "Frontend Development",
    summary: "Clean, responsive interfaces built with modern component architectures and web standards.",
    skills: [
      { name: "Vue.js", context: "Reactive reservation and waitlist UI in DineQueue" },
      { name: "Vite", context: "Fast frontend bundling and development workflow" },
      { name: "HTML5 & Semantic DOM", context: "Accessible landmarks, forms, and live-scoring views" },
      { name: "CSS3 & Responsive Design", context: "Mobile-first layouts for live event judges and desktop dashboards" },
      { name: "REST Client Integration", context: "Asynchronous state updates and real-time score submission" },
    ],
  },
  {
    id: "backend",
    index: "03",
    title: "Backend Development",
    summary: "API design, information retrieval algorithms, and data processing pipelines.",
    skills: [
      { name: "Node.js & Express", context: "Validated REST APIs (~99% uptime, <300ms latency) & DineQueue services" },
      { name: "RESTful API Design", context: "Payload validation, error handling, concurrent request processing" },
      { name: "Information Retrieval & RAG", context: "Okapi BM25, Hashed LSA (SVD), Reciprocal Rank Fusion, claim grounding" },
      { name: "NumPy, pandas & Scikit-learn", context: "Vectorized linear algebra, SVD projections, and ML pipelines" },
    ],
  },
  {
    id: "databases",
    index: "04",
    title: "Databases",
    summary: "Relational modeling, concurrency handling, and strict data integrity enforcement.",
    skills: [
      { name: "SQLite", context: "Normalized schema supporting 10+ concurrent host calendars at 50+ res/min" },
      { name: "SQL (Relational DBMS)", context: "Tables, foreign-key relationships, analytical queries, integrity checks" },
      { name: "Relational Database Design", context: "Entity-relationship modeling, normalization, and constraint validation" },
      { name: "Data Validation", context: "Schema-level and API-level input sanitization and consistency checks" },
    ],
  },
  {
    id: "tools",
    index: "05",
    title: "Developer Tools",
    summary: "Version control, cloud deployment, API testing, and collaborative engineering workflows.",
    skills: [
      { name: "Git & GitHub", context: "Source control, branching workflows, and repository management" },
      { name: "Render", context: "Production cloud deployment for live Event Judging Web Application" },
      { name: "AWS & Azure", context: "Cloud fundamentals and infrastructure familiarity" },
      { name: "Postman", context: "REST endpoint testing, payload validation, and latency checks" },
      { name: "Jira", context: "Issue tracking and agile project coordination" },
      { name: "VS Code, Microsoft 365 & Excel", context: "Daily development environment, documentation, and data analysis" },
      { name: "Claude & GitHub Copilot", context: "AI-assisted workflows paired with manual verification" },
    ],
  },
  {
    id: "networking-systems",
    index: "06",
    title: "Networking and Systems",
    summary: "Root-cause diagnostics across operating systems, hardware, and packet-level network protocols.",
    skills: [
      { name: "Linux / Unix & Windows", context: "OS installation, configuration, CLI diagnostics, system testing" },
      { name: "TCP/IP, DNS & DHCP", context: "IP addressing, LAN configuration, and connectivity troubleshooting" },
      { name: "Wireshark", context: "Packet capture inspection and protocol-level traffic analysis" },
      { name: "Root-Cause Analysis", context: "Methodical hardware, driver, software, and network fault isolation" },
      { name: "Technical Documentation", context: "Documenting reproducible resolutions and preventive maintenance" },
    ],
  },
];

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    id: "gsu-cs",
    period: "Graduated May 2026",
    title: "B.S. in Computer Science (GPA: 3.49)",
    organization: "Georgia State University",
    location: "Atlanta, GA",
    type: "education",
    technologies: ["Computer Science", "Data Structures & Algorithms", "Systems", "Databases", "Networking", "Machine Learning"],
    highlights: [
      "Graduated with a Bachelor of Science in Computer Science (3.49 GPA), with intensive coursework and laboratory projects across software engineering, database management systems, computer networks, and operating systems.",
      "Built and deployed production and research software spanning real-time campus event judging (~99% uptime), automated reservation queueing (DineQueue), hybrid retrieval-augmented generation (Exhibit), and machine learning pipelines.",
    ],
  },
  {
    id: "systems-hardware-lab",
    period: "Academic Laboratory",
    title: "Computer Systems & Hardware — Laboratory Coursework",
    organization: "Georgia State University · Department of Computer Science",
    location: "Atlanta, GA",
    type: "technical-lab",
    technologies: ["Windows", "Linux", "Hardware Configuration", "System Diagnostics", "Preventive Maintenance"],
    highlights: [
      "Installed and configured hardware, peripheral devices, Windows and Linux operating systems, and software applications in a hands-on laboratory environment.",
      "Troubleshot hardware, software, driver, and configuration issues using systematic root-cause diagnostic techniques.",
      "Performed preventive maintenance and system performance checks, documenting technical findings and resolutions so recurring issues could be resolved rapidly.",
    ],
  },
  {
    id: "network-config-project",
    period: "Course Project",
    title: "Computer Network Configuration & Troubleshooting",
    organization: "Georgia State University · Networking Lab",
    location: "Atlanta, GA",
    type: "technical-lab",
    technologies: ["TCP/IP", "DNS", "DHCP", "LAN Fundamentals", "Wireshark"],
    highlights: [
      "Configured and tested a multi-node Local Area Network (LAN) environment including IP addressing, DNS resolution, and DHCP lease allocation.",
      "Captured and analyzed packet-level traffic in Wireshark to isolate connectivity faults and protocol misconfigurations, documenting structured troubleshooting procedures.",
    ],
  },
  {
    id: "dbms-project",
    period: "Course Project",
    title: "Database Management System Design & Implementation",
    organization: "Georgia State University · Database Systems",
    location: "Atlanta, GA",
    type: "technical-lab",
    technologies: ["SQL", "Relational Schema Design", "Data Validation", "Query Testing"],
    highlights: [
      "Designed and implemented a relational SQL database complete with normalized tables, foreign-key relationships, complex queries, and strict data validation rules.",
      "Executed functional and boundary testing, corrected data integrity anomalies, and authored comprehensive schema and query documentation.",
    ],
  },
  {
    id: "internship-placeholder",
    period: "[Placeholder: Dates]",
    title: "[Optional Placeholder: Add Software Engineering / IT Internship or Work Role]",
    organization: "[Company / Organization Name]",
    location: "Atlanta, GA / Remote",
    type: "placeholder",
    technologies: ["Replace or remove in src/data/portfolio.ts"],
    highlights: [
      "No unverified employment history was invented. You can replace this clearly marked placeholder in `src/data/portfolio.ts` with any additional work experience, teaching assistantships, or internships, or toggle it off with one click in the UI.",
    ],
  },
];
