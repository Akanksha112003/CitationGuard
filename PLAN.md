# PLAN.md — CitationGuard MVP

## Goal
Build a polished, genuinely functional AI claim verification web app and local REST API suitable for a Software Engineer Intern (AI Systems) portfolio, deployed to GitHub Pages.

## Milestones
- **M00: Foundation (`feat/m00-foundation`)** — pnpm monorepo, `packages/engine`, `apps/web` (React + Vite + Tailwind + Lucide), `apps/api` (NestJS + Swagger), planning docs, ESLint/TypeScript configs, GitHub Actions CI.
- **M01: Functional Verification Engine (`feat/m01-verification`)** — document ingestion & chunking (TXT/PDF/text), deterministic claim extraction, BM25, semantic cosine similarity, Reciprocal Rank Fusion, NLI verdict classification with conflicting-evidence handling, citation tracing, groundedness scoring, unit tests, basic UI wiring.
- **M02: Browser AI & Complete Interface (`feat/m02-browser-ai`)** — Web Worker running Transformers.js (`WebGPU` with `wasm` fallback), lazy user-initiated model loading with progress & retry, IndexedDB persistence, optional SmolLM2 claim extraction, full verification & evidence inspection UI, claim editing/filtering, JSON/Markdown export, 3+ examples, NestJS API endpoints backed by the shared engine.
- **M03: Evaluation, Polish & Deployment (`feat/m03-release`)** — 30-claim synthetic benchmark (`pnpm benchmark`) comparing lexical vs semantic vs hybrid retrieval (Recall@K, MRR, Accuracy, Macro F1, latency), Evaluation page, responsive check, real browser verification, architecture diagram & screenshots in README, interview prep guide, GitHub Pages deployment.
