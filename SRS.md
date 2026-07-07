# RepoVerse — Software Requirements Specification (SRS)

**Version:** 1.0 · **Author:** namrp · **Date:** 2026-07-05 · **Status:** Draft
**Standard:** Loosely follows IEEE 830. **Scope:** the one-week MVP defined in [PRD.md](PRD.md). Anything in the PRD's "Parked / Non-Goals" is **out of scope** here.

---

## 1. Introduction

### 1.1 Purpose
This SRS specifies the functional and non-functional requirements for the RepoVerse MVP: a web application that analyzes a public GitHub repository and renders it as an interactive 3D "city," paired with an AI copilot that answers questions grounded in the repository's actual code. It is the authoritative reference for what the system must do; the [PRD](PRD.md) covers product rationale and scope trade-offs.

### 1.2 Scope
RepoVerse ingests a public GitHub repo URL, clones and statically analyzes it (AST parsing + git-history mining), stores per-file metrics and code embeddings, computes a deterministic 3D layout, and serves two coupled experiences: (a) a 3D city visualization of the codebase and (b) a retrieval-augmented, tool-using AI copilot whose answers cite real file paths and drive highlights in the city.

**In scope:** JS/TS + Python repositories up to ~800 source files; single-repo analysis; rule-based risk scoring; RAG + agent copilot; 3D city with click-to-inspect and chat-driven highlighting.
**Out of scope (this version):** trained ML defect model, time-slider history replay, incremental re-analysis, clustering/anomaly features, container sandboxing, Kubernetes, auth/accounts, monorepo scale (100k files), live GitHub PR review.

### 1.3 Definitions, Acronyms, Abbreviations
| Term | Meaning |
|---|---|
| **AST** | Abstract Syntax Tree (from tree-sitter) |
| **Chunk** | A function/class-level code segment used as a retrieval/embedding unit |
| **Churn** | Number of commits that modified a file |
| **Coupling degree** | Count of a file's dependency edges (imports + dependents) |
| **District** | A directory, rendered as a treemap region |
| **Building** | A file, rendered as an instanced 3D box |
| **RAG** | Retrieval-Augmented Generation |
| **Risk score** | Rule-based 0–1 value from churn/complexity/authors/coupling |
| **SSE** | Server-Sent Events (one-way progress stream) |
| **pgvector** | Postgres extension for vector similarity search |

### 1.4 References
- [PRD.md](PRD.md) — product requirements and 7-day plan.
- IEEE Std 830-1998 — SRS recommended practice (structural guide).
- tree-sitter, React Three Fiber / three.js, pgvector documentation.

### 1.5 Overview
§2 gives the product context and constraints. §3 specifies external interfaces. §4 specifies functional requirements (FR-*). §5 specifies non-functional requirements (NFR-*). §6 covers the data model. §7 lists assumptions and dependencies. §8 defines acceptance criteria and traceability.

---

## 2. Overall Description

### 2.1 Product Perspective
A self-contained web application delivered as a modular monolith (Next.js full-stack) backed by a single Postgres+pgvector database and external LLM/embedding APIs. Internal modules (`analysis`, `city`, `rag`, `agent`) have clean boundaries so they can later be extracted into services, but ship as one deployable.

### 2.2 Product Functions (summary)
1. Accept and validate a public GitHub repo URL.
2. Clone, parse (tree-sitter), and mine git history under enforced resource caps.
3. Compute per-file metrics, dependency edges, risk scores, and a deterministic city layout.
4. Embed code chunks into pgvector.
5. Stream analysis progress to the client.
6. Render an interactive 3D city with click-to-inspect and dependency highlighting.
7. Answer natural-language questions via a tool-using agent grounded in retrieved code, with validated citations.
8. Highlight buildings in the city in response to copilot answers.

### 2.3 User Characteristics
Single class of user: **Analyst/Viewer** — a developer evaluating an unfamiliar codebase. No authentication, roles, or accounts in this version. Assumes basic familiarity with software repositories.

### 2.4 Constraints
- **C-1** Timebox: 7 days, single developer.
- **C-2** Single language/stack: TypeScript (Next.js) app; no polyglot services.
- **C-3** LLM/embeddings must use free-tier hosted APIs (Groq/Gemini/Voyage); no locally hosted models.
- **C-4** Supported languages for parsing: JS/TS and Python (Go is a stretch goal, not required).
- **C-5** Repository size cap: ≤ 800 source files, ≤ 200 MB clone, ≤ 60 s clone timeout.
- **C-6** No container-level sandboxing; isolation via process timeouts, size caps, and URL validation only.

### 2.5 Assumptions & Dependencies
See §7. Notably: repos are public and reachable; external LLM/embedding APIs are available within free-tier limits; the demo relies on pre-analyzed showcase repos.

---

## 3. External Interface Requirements

### 3.1 User Interfaces
- **UI-1 Landing view:** repo URL input, submit control, and buttons for pre-analyzed showcase repos.
- **UI-2 Analysis/progress overlay:** staged progress (`cloning → parsing → mining → embedding → layout → done`) with a visible percentage/stage label.
- **UI-3 City view:** full-viewport 3D canvas with orbit/zoom/pan; label culling at distance.
- **UI-4 Inspector panel:** opens on building click; shows file path, LOC, complexity, churn, author count, risk score, and direct dependencies.
- **UI-5 Copilot panel:** chat input/history; answers render file citations as clickable chips that select the corresponding building.
- **UI-6 Error/empty states:** invalid URL, oversized repo, parse failure, and analysis-failed messaging.

### 3.2 Software Interfaces
- **SI-1 GitHub (git over HTTPS):** shallow clone (`--depth`) and `git log` mining.
- **SI-2 Embedding API:** text→vector for code chunks (Gemini/Voyage).
- **SI-3 LLM API with tool calling:** Groq/Gemini for the agent loop.
- **SI-4 Postgres + pgvector:** metrics, edges, chunks, embeddings, layout storage and vector search.

### 3.3 API (application endpoints)
- **API-1 `POST /api/analyze`** — body `{ repoUrl }`; starts a staged analysis job; returns a job/analysis id.
- **API-2 `GET /api/analyze/:id/events`** — SSE stream of progress events `{ stage, pct, message }`.
- **API-3 `GET /api/repo/:id/city`** — returns the stored city layout JSON (districts, buildings, edges, encodings).
- **API-4 `POST /api/chat`** — body `{ repoId, message }`; runs the agent loop; returns `{ answer, citations[], highlightPaths[] }`.
- **API-5 `GET /api/repo/:id/file?path=` ** — returns per-file metrics and dependency graph for the inspector.

### 3.4 Agent Tool Interface (internal, invoked by the LLM)
- `search_code(query, k)` → `[{ path, snippet, score }]`
- `get_file_metrics(path)` → `{ loc, complexity, churn, authorCount, risk }`
- `get_dependency_graph(path)` → `{ imports[], dependents[] }`
- `get_riskiest_files(n)` → `[{ path, risk, reasons }]`
- `highlight_in_city(paths[])` → side effect; returns acknowledged paths (validated against the repo file set).

---

## 4. Functional Requirements

### 4.1 Ingestion & Validation
- **FR-1** The system shall accept a public GitHub HTTPS URL and reject non-GitHub, malformed, or non-HTTPS URLs with a clear error.
- **FR-2** The system shall shallow-clone the repository into an ephemeral directory and delete it after analysis completes or fails.
- **FR-3** The system shall enforce a 60 s clone timeout, a 200 MB size cap, and an ~800 source-file cap; on exceeding the file cap it shall sample the largest directories and warn the user.

### 4.2 Static Analysis
- **FR-4** The system shall parse each supported source file (JS/TS, Python) with tree-sitter and chunk it at function/class boundaries (no fixed-size splitting).
- **FR-5** The system shall compute per file: lines of code, approximate cyclomatic complexity, and function count.
- **FR-6** The system shall extract import/require relationships and persist a file→file dependency edge list.

### 4.3 Git-History Mining
- **FR-7** The system shall compute per-file churn (commit count) and distinct author count from `git log`.

### 4.4 Risk Scoring
- **FR-8** The system shall compute a rule-based risk score in [0,1] as a normalized weighted combination of churn, complexity, author count, and coupling degree, and store it per file.
- **FR-9** The system shall expose the contributing factors ("reasons") for a file's risk so the copilot can explain them.

### 4.5 Layout Generation
- **FR-10** The system shall compute a **deterministic** treemap layout (directories→districts, files→buildings) such that the same repository content yields the same layout on every run.
- **FR-11** The system shall persist the layout as JSON including position, footprint (from LOC), height (from complexity), color (from churn), and emissive intensity (from risk) per building.

### 4.6 Embeddings & Retrieval
- **FR-12** The system shall embed each code chunk and store the vector in pgvector with its file path and span.
- **FR-13** The system shall support top-k vector similarity retrieval over chunks for a natural-language query.
- **FR-14** The system shall compute and cache a short repo-level summary at analysis time for use as cheap copilot context.

### 4.7 Progress Streaming
- **FR-15** The system shall emit staged progress events (`cloning, parsing, mining, embedding, layout, done`) to the client via SSE during analysis.
- **FR-16** Each analysis stage shall be idempotent and logged so a failed run reports the failing stage.

### 4.8 3D City Visualization
- **FR-17** The system shall render all buildings using a single InstancedMesh (one draw call for the building set).
- **FR-18** The system shall provide orbit, zoom, and pan camera controls.
- **FR-19** On building click (raycast), the system shall open the inspector (FR: UI-4) and highlight the file's direct dependency edges as arcs.
- **FR-20** The system shall expose an imperative `highlightFiles(paths[])` capability the copilot can invoke to pulse/highlight buildings.
- **FR-21** The system shall cull distant text labels to preserve frame rate.

### 4.9 AI Copilot (RAG + Agent)
- **FR-22** The system shall answer natural-language questions by running an agent loop that may call the §3.4 tools before responding.
- **FR-23** Every factual claim about the code (file paths, dependencies, metrics) in an answer shall be backed by a tool result; the system shall not send the full repository to the LLM.
- **FR-24** The system shall validate every file path referenced in an answer against the analyzed file set and strip/flag any path not present (zero hallucinated paths).
- **FR-25** The system shall return citations as structured data that the UI renders as clickable chips selecting the corresponding building.
- **FR-26** When an answer concerns specific files, the system shall trigger `highlight_in_city` so those buildings are highlighted in sync with the response.

---

## 5. Non-Functional Requirements

### 5.1 Performance
- **NFR-1** Analysis of a ~300-file repo shall complete in < 90 s (excluding external API rate-limit stalls).
- **NFR-2** The city shall render at ≥ 55 FPS for 300–800 buildings on a typical laptop GPU.
- **NFR-3** A copilot response for a typical question shall return in ≤ ~15 s.

### 5.2 Reliability & Availability
- **NFR-4** A failed analysis stage shall surface a clear error naming the stage; a failure shall not leave the app in a broken state for other repos.
- **NFR-5** Pre-analyzed showcase repos shall be servable without re-running the pipeline (demo resilience).

### 5.3 Security
- **NFR-6** Only public GitHub HTTPS URLs shall be accepted; input shall be validated to prevent command/path injection into git operations.
- **NFR-7** Cloned repositories are untrusted data only (never executed); temp clones shall be deleted after use.
- **NFR-8** External API keys shall be server-side only and never exposed to the client.

### 5.4 Usability
- **NFR-9** The primary golden path (paste → city → ask → highlight) shall be completable without documentation.
- **NFR-10** Loading and error states shall be explicit (no silent failures or indefinite spinners).

### 5.5 Maintainability & Portability
- **NFR-11** Analysis, city, RAG, and agent concerns shall live in separately testable modules with defined interfaces.
- **NFR-12** The application shall run as a single Docker container plus a Postgres/pgvector instance via docker-compose, deployable to a free-tier host.

### 5.6 Cost
- **NFR-13** LLM and embedding usage shall stay within free-tier limits by using cached summaries + targeted retrieval rather than whole-repo context.

---

## 6. Data Requirements

### 6.1 Core Entities (logical model)
- **Repo** `(id, url, name, default_branch, file_count, status, created_at, summary)`
- **File** `(id, repo_id, path, language, loc, complexity, function_count, churn, author_count, risk_score, risk_reasons)`
- **DependencyEdge** `(id, repo_id, from_file_id, to_file_id, kind)`
- **CodeChunk** `(id, repo_id, file_id, symbol_name, start_line, end_line, content, embedding vector)`
- **CityLayout** `(repo_id, layout_json)` — districts, building transforms, and visual encodings.

### 6.2 Data Handling
- **DR-1** Embeddings and chunks are keyed to files so an analysis can be re-run and replaced atomically per repo.
- **DR-2** Cloned source is transient; only derived data (metrics, edges, chunks, embeddings, layout, summary) is persisted.

---

## 7. Assumptions & Dependencies
- **A-1** Target repositories are public, reachable, and within the size/file caps.
- **A-2** External LLM and embedding APIs are available and within free-tier quotas during use.
- **A-3** The tree-sitter grammars for JS/TS and Python cover the demo repositories.
- **A-4** The interview/demo uses pre-analyzed showcase repos; live URL paste is a bonus path.
- **A-5** A single Postgres instance with the pgvector extension is available.

---

## 8. Acceptance Criteria & Traceability

The system is accepted when all Definition-of-Done items in the PRD hold, mapped to requirements here:

| Acceptance criterion | Requirements |
|---|---|
| Paste URL → live progress → city renders at ≥55 FPS | FR-1–3, FR-15, FR-17, NFR-1, NFR-2 |
| Click building → inspector + dependency highlight | FR-19, UI-4 |
| Copilot answers ≥2 question types with valid clickable citations | FR-22, FR-23, FR-25 |
| Zero hallucinated file paths | FR-24, NFR-6 |
| Chat references reliably highlight buildings | FR-20, FR-26 |
| Rule-based risk drives red glow; top-N risk works | FR-8, FR-9, FR-11, §3.4 `get_riskiest_files` |
| Deployed to public URL with pre-analyzed showcase repos | NFR-5, NFR-12 |

**Out-of-scope items** (trained defect model, time-slider, incremental re-analysis, clustering/anomaly, sandboxing, K8s, monorepo scale) are tracked as roadmap in [PRD.md](PRD.md) §9 and are explicitly excluded from acceptance for v1.0.
