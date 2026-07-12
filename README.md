# 🏙️ RepoVerse

**Paste any public GitHub repo URL → explore it as a living 3D city, and ask an AI copilot that has actually read the code.**

> Buildings are files: **height = complexity**, **heat = churn**, **red glow = risk**. Districts are directories. Click a building to inspect its metrics and dependencies. Ask the copilot an architecture question and it answers from the real code, cites file paths, and lights up the relevant buildings in the city.

![status](https://img.shields.io/badge/status-live-brightgreen) ![stack](https://img.shields.io/badge/stack-Next.js%20%C2%B7%20Three.js%20%C2%B7%20RAG-blue)

## Features

- **3D code city** — a deterministic treemap layout rendered with React Three Fiber. All buildings draw in a single `InstancedMesh`, so large repos stay at 60 FPS.
- **Static analysis** — per-file lines of code, an approximate cyclomatic-complexity score, function counts, and import/dependency edges.
- **Git-history mining** — per-file churn and author counts from recent commit history drive the heat map.
- **Rule-based risk score** — a transparent weighted blend of churn, complexity, author count, and coupling, shown as a red glow.
- **AI copilot (RAG)** — lexical retrieval over function/class-level code chunks feeds a grounded LLM answer. Every cited path is validated against the real file set, so the copilot **cannot invent files**. Answers highlight buildings in the city — the chat ↔ 3D "money shot".

## How it works

```
Browser (Next.js + R3F)                       Server (Next.js API routes)
──────────────────────                        ───────────────────────────
paste repo URL ─────────► POST /api/analyze ─► fetch tarball (in-memory) ─► parse
                                               metrics · churn · deps · risk
city + copilot ◄──────── RepoAnalysis JSON ◄── treemap layout · chunk

ask a question
  retrieve chunks (in browser)
  ───────────────────────────► POST /api/chat ─► ground LLM · validate paths
  highlight buildings ◄─────── answer + citations + highlightPaths
```

Retrieval runs in the browser so the whole repo is never re-uploaded per chat turn — only the top-k chunks and a few facts are sent to the model.

## Tech stack

Next.js 14 (App Router, TypeScript) · React Three Fiber / three.js · Tailwind CSS · Groq or Google Gemini for the LLM · GitHub REST/tarball API for ingestion. **No database, no clone step** — it runs on serverless as-is.

## Getting started

```bash
npm install
cp .env.example .env.local   # then add an LLM key (see below)
npm run dev                  # http://localhost:3000
```

### Environment variables

Set **one** LLM provider for the copilot (both offer a free tier):

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Groq (recommended). Get one at <https://console.groq.com/keys>. |
| `GEMINI_API_KEY` | Google Gemini alternative. Get one at <https://aistudio.google.com/app/apikey>. |
| `GITHUB_TOKEN` | Optional. Raises the GitHub API rate limit for repo fetching (public-repo read scope). |

The 3D city and analysis work without an LLM key; only the copilot chat requires one.

## Deploy (Vercel)

Designed to host with zero extra infrastructure:

```bash
npm i -g vercel
vercel          # first deploy (preview)
vercel --prod   # production
```

Add `GROQ_API_KEY` (and optionally `GITHUB_TOKEN`) in the Vercel project's Environment Variables.

## Design notes & roadmap

RepoVerse is engineered to run on serverless with no database or clone step. These are deliberate, documented trade-offs vs. the full design, each with a clear upgrade path:

- **Complexity via heuristics** (keyword/regex) instead of a full AST parse → upgrade to **tree-sitter** AST chunking.
- **Lexical retrieval** in the browser instead of vector search → upgrade to **pgvector** embedding search.
- **Rule-based risk score** instead of a trained model → upgrade to a **gradient-boosting defect model** on git-history features.
- **Recent-history churn** (bounded commit window) instead of full `git log` mining → upgrade to a background analysis job.

Longer-term: time-slider history replay, co-change clustering for hidden modules, incremental re-analysis, and an isolated analysis worker per repo.

See [`PRD.md`](PRD.md) and [`SRS.md`](SRS.md) for the full product and requirements specifications.

## Project structure

```
src/
  app/
    page.tsx              # main app shell + state
    api/analyze/route.ts  # analysis pipeline endpoint
    api/chat/route.ts     # copilot endpoint
  components/             # CityCanvas, Inspector, Copilot, ProgressOverlay
  lib/
    analysis/             # github fetch, metrics, deps, risk, treemap layout
    rag/                  # retrieval + client context builder
    agent/                # copilot prompt + anti-hallucination guard
    llm/                  # Groq / Gemini client
```

---

Built by [Namratha R](https://github.com/namrathar-18) · [Portfolio](https://namrathar-18.github.io/portfolio/)
