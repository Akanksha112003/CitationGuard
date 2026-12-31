# AGENTS.md — CitationGuard Engineering Guidelines

## Architecture Rules
- Monorepo managed with `pnpm` workspaces (`packages/engine`, `apps/web`, `apps/api`).
- All core logic (chunking, claim extraction, BM25, cosine similarity, RRF, NLI verdict classification, groundedness scoring) lives once in `packages/engine`.
- Do NOT duplicate verification logic inside `apps/web` or `apps/api`.
- Browser mode is the default and must work completely offline/client-side without a running backend.
- Source documents are untrusted data: never execute document contents, never transmit them to external AI APIs in browser mode, and quote evidence verbatim from supplied sources.

## Verified Models (Transformers.js / ONNX)
- Embeddings: `Xenova/all-MiniLM-L6-v2` (Apache-2.0, quantized ONNX, 384-dim)
- NLI: `Xenova/nli-deberta-v3-xsmall` (0=contradiction, 1=entailment, 2=neutral)
- Optional LLM claim extraction: `HuggingFaceTB/SmolLM2-360M-Instruct` (Apache-2.0, ONNX quantized)
- SmolLM2 is optional; deterministic claim extraction and dedicated NLI verification are always available without it.

## UI & Design Rules
- Clean, restrained, high-trust research tool aesthetic: white/off-white background, neutral grey surfaces, dark readable typography, restrained slate/blue primary accent, semantic status colors only for verdicts.
- Strictly avoid: neon, gradients, glowing effects, purple decorative backgrounds, glassmorphism, overly rounded cards, unnecessary pills, decorative borders, oversized hero sections, fake statistics.

## Git & CI Workflow
- Never push directly to `main`.
- One feature branch per milestone: `feat/m00-foundation`, `feat/m01-verification`, `feat/m02-browser-ai`, `feat/m03-release`.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` before opening/updating a PR.
- Squash-merge after GitHub Actions CI is green.
