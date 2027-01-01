# PLAN.md — CitationGuard MVP

## Goal
Build a polished, genuinely functional AI claim verification web app and local REST API suitable for a Software Engineer Intern (AI Systems) portfolio, deployed to GitHub Pages.

## Milestones
- **M00: Foundation (`feat/m00-foundation`)** — pnpm monorepo, `packages/engine`, `apps/web` (React + Vite + Tailwind + Lucide), `apps/api` (NestJS + Swagger), planning docs, ESLint/TypeScript configs, GitHub Actions CI.
- **M01: Functional Verification Engine (`feat/m01-verification`)** — document ingestion & chunking (TXT/PDF/text), deterministic claim extraction, BM25, semantic cosine similarity, Reciprocal Rank Fusion, NLI verdict classification with conflicting-evidence handling, citation tracing, groundedness scoring, unit tests, basic UI wiring.
- **M02: Browser AI & Complete Interface (`feat/m02-browser-ai`)** — Web Worker running Transformers.js (`WebGPU` with `wasm` fallback), lazy user-initiated model loading with progress & retry, IndexedDB persistence, optional SmolLM2 claim extraction, full verification & evidence inspection UI, claim editing/filtering, JSON/Markdown export, 3+ examples, NestJS API endpoints backed by the shared engine.
- **M03: Evaluation, Polish & Deployment (`feat/m03-release`)** — 30-claim synthetic benchmark (`pnpm benchmark`) comparing lexical vs semantic vs hybrid retrieval (Recall@K, MRR, Accuracy, Macro F1, latency), Evaluation page, responsive check, real browser verification, architecture diagram & screenshots in README, interview prep guide, GitHub Pages deployment.

## M04 · Verification workspace redesign

Branch: `feat/m04-workspace`. Preserve the deployed M03 baseline and ship this change through a checked pull request.

### Design audit and direction

- The current screen gives source ingestion, claim editing, model actions, storage and reporting similar prominence. Rework the hierarchy around two areas: the verification draft and the evidence review.
- Apply [Unslop](https://github.com/heydamir/unslop/blob/main/skills/unslop/SKILL.md) to the real workflow. Establish spacing, color, iconography, concise labels, type hierarchy and responsive layout before fine details. Use actual source and claim content in screenshots.
- Use an application rail on desktop, a compact navigation row on small screens, readable document typography, a slate/blue accent, and semantic verdict colors. Keep imagery out of the workspace so source text and quotations remain the focus.
- Support System, Light and Dark appearance. Persist the selection locally and let native controls follow the active theme.

### Implementation

1. Split the editor, evidence report and benchmark into distinct surfaces. Keep pasted and uploaded sources visible and make the Atlas example easy to load.
2. Add TXT/PDF drop-to-upload through the existing validated parser. Reuse the source metadata and page citations.
3. Extend claim review with add/remove controls and preserve the distinction between an automatically extracted list and an intentionally edited list.
4. Expose hybrid, lexical and semantic retrieval through the existing worker and engine. Add cancellation for model download and verification so users can recover from a slow or unintended run.
5. Add searchable claims and evidence, per-citation copy and CSV report export. Preserve JSON and Markdown exports, local workspace save/restore and offline capability.
6. Restyle the measured benchmark as its own view. Use keyboard-accessible controls, visible focus, reduced-motion support and responsive layouts.

### Verification and release

- Run production build, lint, type checking and tests.
- Exercise drag-and-drop, theme persistence, model verification, filters, copy and downloads in the browser. Verify responsive layouts and an offline reload after online setup.
- Refresh the README screenshots and feature documentation.
- Push only the feature branch using the verified repository account. Open a PR with the milestone scope, wait for CI, and use an explicit squash message without automatic co-author trailers. Verify the deployed app and contributor sidebar.

## M05 · Visual refinement

Keep the M04 layout and workflow. Use neutral surfaces and borders in both themes, one strong blue for primary actions and focus, and semantic colors on verdict indicators. Use standard outline icons for navigation and controls, with text labels for panel headings and actions that already explain themselves. Replace the empty-state illustration with a clear instruction. Verify both themes, contrast, responsive widths, and the existing real-model workflow before releasing through `feat/m05-visual-refinement`.

Review text contrast against [WCAG 2.2 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and keep text labels beside verdicts per [Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

## M06 · Landing page and interactive walkthrough

Use a focused product introduction with a direct link to the verification workspace. Build an interactive example based on the measured Atlas demo, with selectable claims and a short, replayable evidence trace. Animate opacity and transforms and provide a static reduced-motion view. Avoid decorative left borders throughout the product. The workspace remains directly available at the #workspace fragment, with the draft retained when navigating between it and the landing page during the session. Verify navigation, themes, reduced motion, desktop and mobile layouts, real verification, offline reload, and CI before release.

## M07 · Docs, contact, and site details

- Put Docs and Contact us in the public navbar and workspace navigation. Rename the workspace repository link to GitHub.
- Write a plain-language guide for adding documents, reviewing claims, interpreting results, and saving reports. Include common questions about offline use and PDFs.
- Provide a subject and message form that opens a Gmail draft addressed to the project contact. The sender reviews and sends it in Gmail.
- Add a structured footer with product and support links. Expand the landing page with a compact verdict guide and short motion tied to scrolling, with reduced-motion support.
- Verify desktop and mobile navigation, input validation, the Gmail recipient and encoded draft fields, and the existing offline workspace.

## M08 · Multi-document examples

- Replace the landing walkthrough with an incident review that distinguishes partial improvement, full recovery, response-time metrics, and an unsupported root-cause claim.
- Provide ready-to-copy incident source text and an answer in Docs. Keep the filenames when opening the example from the verification workspace.
- Add a procurement case that compares a planning estimate, signed terms, and conflicting backup retention records.
- Verify both cases with the actual models and test copying the full sample into the workspace.
  Add plain-language help for claim splitting and retrieval directly in the workspace and guide.

## M09 · Downloadable starter example

Put a plain-language description at the top of Docs. Give the incident example a ready-to-upload source TXT and a separate copyable answer, with the option to paste the sources instead. Use four distinct, high-contrast dots paired with verdict text in both themes. Verify the actual download, upload, and resulting report before release.

## M10 · One-click example and model progress

- Put a Try this example button in Docs that loads the Northstar migration case into the workspace. Keep the source-only TXT and separate answer for the manual flow.
- Use seven named records, including a draft proposal, signed rollout approval, pilot metrics, competing backup records, and a separate project for comparison.
- Explain each model by name as it prepares. State why the files are needed and that the browser reuses them while they are cached.
- Put the hosted app and research-paper upload limits first in the README. Keep technical material collapsed.
- Exercise the prefilled and downloaded examples, model progress and cache reuse, full PDF ingestion, and release checks.

## M11 · Workspace controls

Make the landing example open a prefilled workspace. Put visible labels beside the example picker and draft controls, keep the selected example visible, and explain what is saved. Verify persistence and menu dismissal with a pointer and keyboard.

## M12 · Shared navigation and mobile layout

Render one site navbar and footer around every page. Keep Workspace and Benchmark as secondary controls. Use a touch-friendly menu on phones and keep the report easy to reach. Verify common navigation, mobile widths, retained drafts, and reduced-motion behavior.
