# RepoVerse — One-Week MVP PRD

> **One-line pitch:** Paste a GitHub repo URL → it's analyzed and rendered as a living 3D city (buildings = files, height = complexity, heat = churn, red glow = risk), with an AI copilot that has *actually read the code*, answers architecture questions with cited file paths, and highlights the relevant buildings in 3D as it talks.

**Author:** namrp · **Date:** 2026-07-05 · **Timebox:** 7 days, solo · **Status:** Draft

**Companion doc:** [SRS.md](SRS.md) — the formal Software Requirements Specification (functional/non-functional requirements, interfaces, data model, constraints). The PRD says *what & why*; the SRS says *precisely what the system must do*. Keep them in sync — the SRS scope mirrors this PRD's one-week MVP.

> **Deliverable — TODO:** Produce the SRS as a **Microsoft Word (`.docx`) document** (`SRS.docx`), generated from [SRS.md](SRS.md), for formal submission. The Markdown file is the source of truth; the Word version is the deliverable copy (title page, headings, page numbers, requirement tables).

---

## 0. Reality Check (read this first)

The original vision (5 microservices, 7 AI concepts, K8s Job-per-analysis, MLflow, a trained gradient-boosting defect model, git-history time-slider replay, incremental re-analysis) is a **6–8 week build**. It cannot ship in one week.

This PRD deliberately trades breadth for a **single, complete, demo-able vertical slice**. The rule for every feature decision is:

> **Does it make the "agent reads real code → cites paths → lights up the 3D city" moment work? If yes, build it. If no, park it.**

Everything parked is not deleted — it's kept as an **architecture talking point** you can defend in an interview without having built it (see §9).

**Stack collapse for speed:** one TypeScript app (Next.js full-stack) instead of 5 polyglot services. LLM via a hosted free tier (Groq/Gemini). This is the single biggest time-saver and is defensible: "I ran it as a modular monolith with clean service boundaries so it splits into microservices later without rewrites."

---

## 1. Goals & Non-Goals

### Goals (must be true at end of week)
1. User pastes a **small/medium GitHub repo URL** (< ~800 source files) and watches a live progress bar as it's analyzed.
2. A **3D city** renders: districts = directories, buildings = files, height = complexity, color heat = churn, red glow = risk score. Runs at 60 FPS via InstancedMesh.
3. **Click a building** → inspector panel shows file path, metrics, and its direct dependencies highlighted in the city.
4. An **AI copilot** answers questions about the repo using **retrieved real code**, **cites file paths**, and **cannot invent paths** (every claim traces to a tool result).
5. **Chat ↔ 3D are wired**: when the copilot references files, those buildings pulse/highlight in the city. *This is the demo money shot — it must work.*
6. Deployed and reachable at a public URL, with a 90-second scripted demo.

### Non-Goals (explicitly out this week)
- Trained ML defect model (use a transparent **rule-based risk score** instead — see §4.5).
- Time-slider history replay.
- Incremental re-analysis on new commits.
- Kubernetes, K8s Jobs, MLflow, Prometheus/Grafana.
- Clustering + anomaly detection as live features.
- Multi-repo / monorepo scale (100k files). Cap at ~800 files.
- Real-time collaboration, auth/accounts, PR review against a live GitHub PR.
- Sandboxed container-per-clone (use process-level timeouts + size caps this week; note the container story as future work).

---

## 2. Target User & Core Use Case

**Primary user:** the interviewer / a developer evaluating an unfamiliar codebase.
**Job-to-be-done:** "Help me understand a codebase I've never seen — where's the risky code, how does X flow through it, what depends on what — faster than reading it file by file."

**Golden path (the demo):**
1. Paste `https://github.com/some/small-repo`.
2. Progress: `cloning → parsing → mining git → embedding → done` (~30–90s).
3. City renders. User rotates/zooms.
4. User asks: *"Where's the riskiest code to touch, and why?"* → copilot cites 2–3 files, those buildings glow, panel opens.
5. User asks: *"How does auth flow through this repo?"* → copilot traces imports across files, cites paths, arcs light up between the relevant buildings.

---

## 3. Success Metrics (how we grade the week)

| Metric | Target |
|---|---|
| Time to analyze a 300-file repo | < 90s |
| City render frame rate (300–800 buildings) | ≥ 55 FPS |
| Copilot answers with ≥1 valid, clickable file citation | 100% of code questions |
| Hallucinated file paths (paths not in repo) | 0 (enforced, not hoped) |
| Chat→3D highlight fires on file references | Works reliably in demo repo |
| Public URL live | Yes |

---

## 4. Functional Requirements

### 4.1 Ingest & Analysis Pipeline
- Accept a public GitHub HTTPS URL. Validate host + shape.
- **Clone** shallow (`git clone --depth 50`) into a temp dir. Enforce: 60s clone timeout, 200 MB size cap, file-count cap (~800 source files; if exceeded, sample largest directories and warn).
- **Parse** each source file with **tree-sitter** (web-tree-sitter / node bindings). Languages for MVP: **JS/TS, Python** (add Go if time). Chunk by function/class node, not fixed size.
- **Metrics per file:** lines of code, cyclomatic complexity (approx via control-flow node counts), function count.
- **Git mining:** `git log` to compute **churn** (commit count touching file) and **author count** per file. Extract **imports/requires** for a file→file dependency edge list.
- Persist to Postgres. Emit progress events over **SSE** (Server-Sent Events) — simpler than WebSocket, fine for one-way progress.
- Pipeline is a **staged job** (`clone → parse → mine → embed → layout`), each stage idempotent and logged. (Run in-process with an async queue; do NOT build Redis/BullMQ this week unless day 7 has slack.)

### 4.2 City Layout
- **Deterministic treemap** placement: same repo → same city every time (spatial memory). Directories = nested treemap rectangles (districts); files = buildings placed within their district rectangle.
- Layout computed **server-side once**, stored as JSON, so the client just renders.
- Building encoding: `height = f(complexity)`, `footprint = f(LOC)`, `color = churn heat ramp`, `emissive red = risk score`.

### 4.3 3D Rendering (React Three Fiber + three.js)
- **InstancedMesh** for all buildings (one draw call). This is non-negotiable for the FPS story.
- Camera: orbit controls, zoom, pan.
- **Click-to-inspect:** raycast → building → open inspector panel (path, metrics) → highlight direct dependency edges as arcs.
- **Highlight API:** an imperative `highlightFiles(paths[])` the copilot can call to pulse buildings.
- LOD/label culling: only show text labels for buildings near the camera.

### 4.4 Copilot (RAG + Agent with tool calling)
- **Embeddings:** embed code chunks (function/class level) → store in **pgvector**. Use a hosted embedding API (Gemini/Voyage free tier) to avoid running a model locally.
- **Agent tools** (each returns real data from Postgres/pgvector; the agent may ONLY assert things backed by a tool result):
  - `search_code(query)` → top-k code chunks with file paths.
  - `get_file_metrics(path)` → LOC, complexity, churn, risk.
  - `get_dependency_graph(path)` → direct imports/dependents.
  - `get_riskiest_files(n)` → top-n by risk score.
  - `highlight_in_city(paths[])` → triggers the 3D highlight (side-effect tool).
- **Anti-hallucination guard:** post-process the answer; any file path mentioned that is NOT in the analyzed file set is stripped/flagged. Citations render as clickable chips that select the building.
- **Cost guard:** never send whole repo to the LLM. Agent works from retrieved chunks + a cached one-paragraph repo summary (map-reduce summary computed once at analysis time).
- LLM via Groq (Llama) or Gemini free tier.

### 4.5 Risk Score (rule-based, honest)
- **Not** a trained model this week. A transparent weighted score:
  `risk = w1·norm(churn) + w2·norm(complexity) + w3·norm(author_count) + w4·norm(coupling_degree)`
- Normalized 0–1, drives the red glow. Present it exactly as what it is: "a rule-based baseline; the roadmap replaces it with gradient boosting trained on git-history features — a known research area with published baselines."

### 4.6 Frontend Shell
- Landing: URL input + example repo buttons (pre-warmed, so the demo never depends on a cold clone).
- Analysis view: 3D city (main), copilot chat (side panel), inspector (on click), progress overlay during analysis.

---

## 5. Architecture (one-week shape)

```
┌────────────────────────── Next.js (App Router) ──────────────────────────┐
│  React Three Fiber city  ·  Copilot chat panel  ·  Inspector             │
│                           │  SSE (progress)  ·  POST /chat               │
│  ─────────────────────────┼──────────────────────────────────────────    │
│  API routes / server:                                                     │
│   /analyze  → staged job: clone → tree-sitter parse → git mine →          │
│               embed(pgvector) → treemap layout → store                    │
│   /chat     → agent loop (tool calling) over Postgres + pgvector + LLM    │
└───────────────────────────────────────────────────────────────────────────┘
        Postgres + pgvector (metrics, edges, chunks, embeddings, layout)
        Temp filesystem (ephemeral clone, deleted after analysis)
```

- **One deployable** (Next.js) + **one Postgres** (with pgvector). LLM + embeddings are external APIs.
- Clean internal module boundaries (`/lib/analysis`, `/lib/rag`, `/lib/agent`, `/lib/city`) so the "splits into microservices later" story is real, not hand-waved.

**Deploy:** single container to Render/Railway/Fly (free tier) or a small EC2 with docker-compose (app + Postgres). Frontend and backend are the same Next.js app, so no separate hosting.

---

## 6. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| App | Next.js 15 (App Router, TypeScript) | Full-stack in one repo; fastest path |
| 3D | React Three Fiber + three.js (InstancedMesh) | The perf story + declarative scene |
| Parsing | web-tree-sitter / node-tree-sitter (JS/TS + Python grammars) | AST chunking beats fixed-size |
| DB | Postgres + pgvector | Metrics + vector search in one store |
| Embeddings | Gemini / Voyage free tier | No local model to host |
| LLM | Groq (Llama) or Gemini free tier | Fast, ₹0, tool-calling support |
| Git | simple-git or child_process `git` | Clone + log mining |
| Deploy | Docker + Render/Railway/Fly or EC2 | Single container, public URL |

---

## 7. Seven-Day Build Plan

Each day ends with something demoable. If a day slips, cut scope within the day — do not push the pipeline into day 7.

- **Day 1 — Skeleton + Analysis core.**
  Next.js scaffold, Postgres+pgvector up (docker-compose), `/analyze` route: clone a repo, tree-sitter parse JS/TS+Python, compute LOC/complexity/function count, store per-file rows. *Demo: hit endpoint, see rows in DB for a real repo.*

- **Day 2 — Git mining + layout + progress.**
  `git log` churn + author count, import edge extraction, deterministic treemap layout → JSON, SSE progress events, landing page with URL input + progress bar. *Demo: paste URL, watch progress complete, layout JSON produced.*

- **Day 3 — The 3D city.**
  R3F scene, InstancedMesh buildings from layout JSON, churn color ramp, orbit controls, click-to-inspect raycast + inspector panel, dependency arc highlight. *Demo: real repo renders as a navigable city, click a file, see its deps.* **(Verify 55+ FPS here.)**

- **Day 4 — RAG copilot (retrieval only).**
  Embed chunks → pgvector at analysis time, cached repo summary, `/chat` doing retrieve → answer with cited paths, chat panel UI. *Demo: ask a question, get an answer citing real files.*

- **Day 5 — Agent tools + chat↔3D wiring.**
  Convert `/chat` to an agent loop with the §4.4 tools, anti-hallucination path guard, `highlight_in_city` wired to the imperative city highlight. *Demo: THE money shot — ask "riskiest code?", buildings glow, citations clickable.*

- **Day 6 — Risk score + polish.**
  Rule-based risk score → red glow, top-N risk tool, example-repo buttons (pre-warmed), loading/error states, empty/edge handling, mobile-ish resize. *Demo: full golden path clean end-to-end.*

- **Day 7 — Ship + demo.**
  Dockerize, deploy to public URL, seed 2–3 pre-analyzed showcase repos so the demo never waits on a cold clone, record 90s walkthrough, write README + the "what I'd build next" section. **Buffer for whatever slipped.**

---

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Arbitrary repos break the parser | Demo dies live | Pin 2–3 known-good showcase repos, pre-analyzed and cached; treat live paste as bonus |
| Cold clone/analysis too slow on stage | Awkward wait | Pre-warm showcase repos; show progress bar honestly for live pastes |
| 3D perf tanks on 800 buildings | Kills the FPS story | InstancedMesh from day 3, verify FPS immediately, cap file count |
| Agent invents file paths | Destroys credibility | Hard path-validation guard against the known file set; 0 tolerance |
| tree-sitter multi-language setup eats a day | Pipeline slips | Ship JS/TS + Python only; Go is a stretch goal, not a requirement |
| Scope creep toward parked features | Nothing finishes | §1 non-goals are frozen; parked items live in §9 only |

---

## 9. Parked — "Defensible, Not Built" (interview answers, roadmap)

Keep these ready to *discuss* even though they're not in the MVP:

- **Trained defect model:** gradient boosting on git-history features (churn, author count, coupling, complexity trends); cite the published defect-prediction literature; MLflow versioning + drift check as history grows.
- **Co-change clustering:** unsupervised grouping by git co-change history → "hidden modules." Why git history not imports: it catches *logical* coupling invisible to static analysis.
- **Anomaly detection:** flag files whose coupling/complexity suddenly spikes across commits.
- **Time-slider replay:** replay repo history commit-by-commit as the city grows.
- **Incremental re-analysis:** diff git tree, reprocess only changed files, invalidate only their embeddings.
- **Sandboxing:** clone in an ephemeral, network-egress-free container with size caps/timeouts.
- **K8s Job-per-analysis:** each analysis is an isolated Job pod that dies on completion — isolation + autoscaling story.
- **Monorepo scale (100k files):** sampling + on-demand district loading.

---

## 10. Definition of Done

- [ ] Paste a public repo URL → live progress → 3D city renders at ≥55 FPS.
- [ ] Click any building → inspector + dependency highlight.
- [ ] Copilot answers ≥2 distinct question types with valid clickable citations, 0 hallucinated paths.
- [ ] Chat references reliably highlight buildings in the city.
- [ ] Rule-based risk score drives red glow; top-N risk query works.
- [ ] Deployed to a public URL with 2–3 pre-analyzed showcase repos.
- [ ] 90-second demo recorded; README documents build + the §9 roadmap.
