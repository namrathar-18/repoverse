# 🏙️ RepoVerse

**The developer intelligence platform that turns any codebase into a living 3D city — with an AI copilot that has actually read the code.**

> Buildings are files: **height = complexity**, **heat = churn**, **red glow = risk**. Districts are directories. Click a building to inspect its metrics and dependencies. Ask the copilot an architecture question and it answers from the real code, cites file paths, and lights up the relevant buildings.

![status](https://img.shields.io/badge/status-live-brightgreen) ![stack](https://img.shields.io/badge/stack-Next.js%20%C2%B7%20Three.js%20%C2%B7%20Prisma%20%C2%B7%20RAG-blue)

### 🌐 Live: **[repoverse-nu.vercel.app](https://repoverse-nu.vercel.app)**

Create a free account, paste any public GitHub repo URL, and explore it as a 3D city with the AI copilot.

---

## Platform modules

| Module | What it does |
|---|---|
| **Explorer** | The flagship 3D code city + AI copilot. Analyze any public GitHub repo in seconds. |
| **Dashboard** | Workspace overview — usage meters, totals, recent projects. |
| **Projects** | Every analysis is saved to your account. Revisit any city, any time. |
| **Insights** | Aggregated language distribution and a risk leaderboard across your repos. |
| **API Keys** | Create/revoke keys for the public REST API and automate analysis in CI. |
| **Settings & Billing** | Profile, plan limits, and Free / Pro / Enterprise tiers. |

## Core capabilities

- **Authentication & accounts** — email/password (bcrypt) plus **Google and GitHub OAuth sign-in**, JWT httpOnly sessions, and Edge-middleware-protected routes. Ready for SSO on Enterprise.
- **Multi-agent AI** — six specialized agents (Copilot, **Architect, Security, Performance, Refactoring, Docs**) over one grounded, citation-validated engine.
- **Issue detection engine** — committed secrets, insecure patterns (eval, SQL concatenation, XSS vectors), huge files, long functions, deep nesting, duplicate blocks, and **circular dependencies** (Tarjan SCC over the import graph).
- **Repo health score** — 0–100 per repository from risk + issue mix, tracked per project and aggregated on the dashboard.
- **Reports** — one-click Markdown / CSV / JSON exports of any analysis.
- **3D code city** — a deterministic treemap rendered with React Three Fiber. All buildings draw in a single `InstancedMesh` for 60 FPS at scale.
- **Static analysis** — per-file LOC, approximate cyclomatic complexity, function counts, and import/dependency edges.
- **Git-history mining** — per-file churn and author counts drive the heat map.
- **Rule-based risk score** — a transparent weighted blend of churn, complexity, authorship, and coupling.
- **AI copilot (RAG)** — browser-side lexical retrieval feeds a grounded LLM answer; every cited path is validated against the real file set, so it **cannot invent files**. Answers highlight buildings in the city.
- **Plans & usage metering** — per-plan monthly limits on analyses and copilot questions, enforced server-side.
- **Public REST API** — API-key-authenticated `POST /api/v1/analyze` for CI integrations and PR risk-gating.

## Architecture

```
Browser (Next.js + R3F)              Server (Next.js API routes + Prisma)
──────────────────────               ──────────────────────────────────────
auth: /login /signup ──────────────► /api/auth/*  → bcrypt + JWT cookie
protected /app/* ──(edge middleware verifies JWT)
Explorer ──────────► POST /api/analyze ─► gate usage → fetch tarball (in-mem)
                                          metrics · churn · deps · risk · layout
city + copilot ◄──── RepoAnalysis ◄────── persist Project (Postgres)
copilot Q ─────────► POST /api/chat ────► gate → ground LLM → validate paths
CI / scripts ──────► POST /api/v1/analyze (Bearer API key)

                       PostgreSQL  ·  User · Project · ApiKey · UsageEvent
```

## Tech stack

Next.js 14 (App Router, TypeScript) · React Three Fiber / three.js · Tailwind CSS · **Prisma + PostgreSQL** · JWT auth (`jose`) + `bcryptjs` · Groq or Google Gemini for the LLM · GitHub tarball API for ingestion.

## Getting started

```bash
npm install                          # runs prisma generate

# 1. Start a local Postgres (or point DATABASE_URL at Neon/Supabase)
docker compose up -d db

# 2. Configure environment
cp .env.example .env.local           # set DATABASE_URL, AUTH_SECRET, an LLM key
#    generate a secret:  openssl rand -hex 32

# 3. Create the schema
npm run db:push

# 4. Run
npm run dev                          # http://localhost:3000
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (Neon / Supabase / Vercel Postgres / local). |
| `AUTH_SECRET` | ✅ | Secret for signing session tokens. `openssl rand -hex 32`. |
| `GROQ_API_KEY` | for copilot | Groq LLM (free tier) — <https://console.groq.com/keys>. |
| `GEMINI_API_KEY` | alt | Google Gemini alternative — <https://aistudio.google.com/app/apikey>. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | Enables "Continue with Google" (redirect URI: `/api/auth/google/callback`). |
| `GITHUB_OAUTH_CLIENT_ID` / `GITHUB_OAUTH_CLIENT_SECRET` | optional | Enables "Continue with GitHub" (callback: `/api/auth/github/callback`). |
| `GITHUB_TOKEN` | optional | Raises GitHub API rate limit for repo fetching. |

## Deploy (Vercel + managed Postgres)

1. Create a Postgres database (Neon free tier is a good fit for serverless).
2. Import the repo into Vercel.
3. Set env vars: `DATABASE_URL`, `AUTH_SECRET`, `GROQ_API_KEY` (+ optional `GITHUB_TOKEN`).
4. Deploy. The build runs `prisma generate` automatically; run `npm run db:push` (or a migration) once against the production database.

## Design notes & roadmap

Engineered to run on serverless with no clone step. Deliberate, documented trade-offs, each with an upgrade path:

- **Complexity via heuristics** → tree-sitter AST parsing.
- **Lexical retrieval** → pgvector embedding search.
- **Rule-based risk** → gradient-boosting defect model on git-history features.
- **Recent-history churn** → full `git log` mining in a background worker.

Longer-term: GitHub SSO, Stripe billing, PR-review bot, time-slider history replay, co-change clustering, and team workspaces.

See [`PRD.md`](PRD.md) and [`SRS.md`](SRS.md) for the full product and requirements specifications.

## Project structure

```
prisma/schema.prisma       # User · Project · ApiKey · UsageEvent
src/
  middleware.ts            # edge JWT route protection
  app/
    page.tsx               # marketing landing
    pricing/ login/ signup/
    app/                   # authenticated shell + modules
      page.tsx (dashboard) explorer/ projects/ insights/ keys/ settings/
    api/
      auth/  analyze/  chat/  projects/  keys/  v1/analyze/
  components/              # Explorer, CityCanvas, Copilot, Inspector, AppShell, AuthForm
  lib/
    auth/                  # password, session (jose), user, apikey
    analysis/  rag/  agent/  llm/  plans.ts  usage.ts  db.ts
```

---

Built by [Namratha R](https://github.com/namrathar-18) · [Portfolio](https://namrathar-18.github.io/portfolio/)
