# CitationGuard

CitationGuard checks claims against the sources you provide. It retrieves passages, evaluates them with a local natural language inference model, and shows the passages behind each verdict.

[GitHub Pages demo](https://akanksha112003.github.io/CitationGuard/)

![CitationGuard Atlas verification report](docs/workspace.png)

## Run locally

Use Node.js 22 and pnpm 12.31.0.

```bash
pnpm install --frozen-lockfile
pnpm --filter @citationguard/engine build
pnpm dev:web
```

Open http://localhost:5173. Paste sources or upload TXT and text-based PDFs, or choose one of three examples. Enter an answer, optionally extract and edit claims, then select **Verify claims**. The first verification downloads model weights. Your documents and answer stay in the browser. Filter claims by verdict and export the report as JSON or Markdown.

The production build caches its application files. After a successful online verification, you can reopen the app and verify offline while the browser retains the cached files and models. Select **Save locally** to save your sources, answer, and edited claims in IndexedDB. Use **Remove saved workspace** to clear that copy.

For the optional local NestJS API, run `pnpm build` and `pnpm --filter @citationguard/api start`. Swagger is at http://localhost:3001/api/docs. The verification request accepts `answer` and `documents`, where each document contains `name` and `text`.

## Architecture

```mermaid
flowchart LR
  UI[React workspace] --> Worker[Browser worker]
  API[NestJS API] --> Engine
  Worker --> Engine[Shared TypeScript engine]
  Engine --> Embed[MiniLM embeddings]
  Engine --> NLI[DeBERTa NLI]
  Engine --> Report[Verdicts and source quotations]
```

The engine segments sources and answers into sentences. BM25 ranks lexical matches, MiniLM embeddings rank semantic matches by cosine similarity, and reciprocal rank fusion combines both rankings. DeBERTa evaluates each retrieved passage as a premise paired with the claim as its hypothesis. Evidence that crosses the confidence thresholds determines support, contradiction, or conflicting evidence. Otherwise the result is insufficient evidence. Groundedness is the fraction of claims classified as supported.

The browser worker tries WebGPU when available. It checks support, contradiction, and neutrality on fixed examples before using the runtime, and falls back to WebAssembly when those checks or inference fail. The API loads the same ONNX weights through Transformers.js in Node.js.

## Evaluation

Run `pnpm benchmark` to regenerate [measured results](benchmarks/results.json) on 30 synthetic claims. Each retrieval method uses the same NLI model. Recall@4 and MRR use the 25 claims with a labelled evidence passage. Macro F1 averages the three expected verdict classes.

| Retrieval | Recall@4 | MRR | Accuracy | Macro F1 |
| --- | ---: | ---: | ---: | ---: |
| Lexical | 84% | 0.835 | 83.3% | 0.889 |
| Semantic | 100% | 0.843 | 50.0% | 0.286 |
| Hybrid | 100% | 0.817 | 50.0% | 0.286 |

Semantic and hybrid retrieval recovered more labelled passages but also surfaced similar passages about other entities. The NLI model sometimes treated those passages as contradictory. The benchmark records individual errors and warm Node.js timings. It is a small synthetic dataset and does not establish general accuracy.

## Limitations

Sentence extraction can leave compound claims intact. The optional SmolLM2 download proposes splits of independent factual clauses. CitationGuard accepts only splits that retain the original wording and order, with allowance for punctuation and a coordinating `and`. Edit the remaining compound claims for clearer verdicts. The browser needs initial network access for model weights, and device capabilities and storage affect performance. Scanned PDFs require text extraction upstream. CitationGuard evaluates support within the supplied documents.

See the [technical interview guide](docs/interview-guide.md) for design tradeoffs.
