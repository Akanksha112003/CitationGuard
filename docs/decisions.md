# Architecture & Dependency Decisions

## Selected Models (Verified ONNX Compatibility)

| Role | Model ID | License | Rationale |
|---|---|---|---|
| Sentence Embeddings | `Xenova/all-MiniLM-L6-v2` | Apache-2.0 | Tiny quantized ONNX (~23 MB), fast in browser WASM/WebGPU, 384-dim vectors, strong semantic retrieval baseline. |
| Natural Language Inference | `Xenova/nli-deberta-v3-xsmall` | MIT / DeBERTa-v3* | Dedicated 3-class NLI cross-encoder (`0: contradiction`, `1: entailment`, `2: neutral`) with ONNX quantized weights. Much more reliable and lightweight than prompting a 360M LLM for entailment. |
| Optional Claim Extractor | `HuggingFaceTB/SmolLM2-360M-Instruct` | Apache-2.0 | Small instruct model with ONNX weights (`q4`/`q4f16`). Used strictly as an optional user-initiated enhancement for splitting compound answers; never required for verification. |

\*Verify Hugging Face model card metadata when updating license notices.

## Why LangChain.js and LangGraph.js Are Omitted

Per project requirements, LangChain.js and LangGraph.js should only be added if they provide a clear practical advantage without bloating browser bundles or duplicating simple TypeScript modules.

- **Document chunking, BM25, cosine similarity, and RRF** are straightforward, deterministic, zero-dependency TypeScript algorithms (~200 lines total in `packages/engine`), easily unit-tested and 100% browser/Node compatible.
- **Verification orchestration** is a clean sequential pipeline: `ingest → chunk → extract claims → retrieve (BM25 / semantic / hybrid) → NLI classify → aggregate verdicts & groundedness`. There is no multi-agent loop or dynamic graph routing that justifies LangGraph.js.
- Omitting both frameworks keeps the Vite production bundle smaller, eliminates abstraction overhead, avoids Node-only peer dependencies in the browser, and makes every algorithmic step transparent and inspectable.

## Browser vs Backend Mode

Both `apps/web` (Browser Mode) and `apps/api` (NestJS Mode) import the exact same `@citationguard/engine` workspace package. Inference adapters satisfy a tiny interface (`EmbeddingProvider`, `NliProvider`, `ClaimExtractionProvider`), so:
- The browser executes Transformers.js inside a Web Worker using WebGPU (with WebAssembly fallback).
- The NestJS API executes Transformers.js in Node.js (or accepts deterministic/injected providers for unit tests).
