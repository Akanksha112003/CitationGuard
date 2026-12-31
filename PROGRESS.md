# CitationGuard progress

- The original foundation commit `6a48f73` is preserved on `feat/m00-foundation` and is an ancestor of the continuation branch `feat/m01-verification`.
- The shared engine implements sentence extraction, provenance-preserving chunking, BM25, cosine similarity, rank fusion, NLI verdicts, and groundedness.
- The browser can accept pasted text and TXT/PDF uploads, edit extracted claims, run ONNX inference in a WebAssembly worker, display evidence, and export JSON. WebGPU is disabled after it returned incorrect verdicts in the local smoke test.
- NestJS exposes health, capabilities, claim extraction and verification routes. The browser runs independently of the API.
- `pnpm benchmark` ran the 30-claim evaluation using real models. See `benchmarks/results.json` for scores, timings, and errors.
- Local build, lint, type checks and tests passed. A Microsoft Edge smoke test verified the four Atlas verdicts, report download, repeat verification with networking disabled, and the mobile layout. This check exercised offline inference in an open tab.
- This clone uses the repository-local Git Credential Manager account `Akanksha112003`. GitHub's API confirmed administrator and push access.
- The Pages workflow is committed with the app. Remote CI, merge and the public deployment are verified separately.
- Optional SmolLM2 extraction remains future work.
