# 🏙️ RepoVerse — Codebases as Living 3D Cities

> Paste a GitHub repo URL → it's analyzed and rendered as a living 3D city — buildings are files, height is complexity, heat is churn, red glow is risk — with an AI copilot that has *actually read the code*, answers architecture questions with cited file paths, and lights up the buildings it references as it talks.

![status](https://img.shields.io/badge/status-in%20build-orange) ![stack](https://img.shields.io/badge/stack-Next.js%20%C2%B7%20Three.js%20%C2%B7%20RAG-blue)

## The core loop

1. Paste a small/medium GitHub repo URL and watch a live progress bar: `cloning → parsing → mining git → embedding → done`.
2. A 3D city renders at 60 FPS via `InstancedMesh`: districts = directories, buildings = files, height = complexity, color heat = churn, red glow = risk.
3. Click a building → inspector shows the file's path, metrics, and direct dependencies highlighted across the city.
4. Ask the copilot *"Where's the riskiest code to touch, and why?"* — it answers from retrieved real code, cites file paths it cannot invent, and the cited buildings pulse in the city.

## Design principles

- **Verifiable answers only** — every copilot claim traces to a tool result; cited paths are validated against the parsed file graph before rendering.
- **Modular monolith** — one Next.js full-stack app with clean service boundaries that splits into microservices later without rewrites.
- **The demo money shot** — chat ↔ 3D wiring: when the copilot references files, those buildings light up.

## Documents

| Doc | Purpose |
| --- | --- |
| [PRD.md](PRD.md) | Product requirements — what & why, one-week MVP scope |
| [SRS.md](SRS.md) | IEEE-style Software Requirements Specification — precisely what the system must do |

## Roadmap

Trained defect-risk model, git-history time-slider replay, incremental re-analysis on new commits, and monorepo scale — parked deliberately; the MVP proves the loop first.

---

Built by [Namratha R](https://github.com/namrathar-18) · [Portfolio](https://namrathar-18.github.io/portfolio/)
