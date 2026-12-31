# CitationGuard

CitationGuard checks claims against the sources you provide. It retrieves passages, evaluates them with a local natural language inference model, and shows the passages behind each verdict.

[Interactive walkthrough](https://akanksha112003.github.io/CitationGuard/) · [Open verification workspace](https://akanksha112003.github.io/CitationGuard/#workspace)

[User guide](https://akanksha112003.github.io/CitationGuard/#docs) · [Contact](https://akanksha112003.github.io/CitationGuard/#contact)

![CitationGuard landing page with the interactive evidence walkthrough](docs/landing.png)

![CitationGuard Atlas verification report](docs/workspace.png)

The workspace also supports [dark appearance](docs/workspace-dark.png) and follows the system theme by default.

## Run locally

Use Node.js 22 and pnpm 12.31.0.

```bash
pnpm install --frozen-lockfile
pnpm --filter @citationguard/engine build
pnpm dev:web
```

Open http://localhost:5173 and select **Open workspace**. You can also go directly to http://localhost:5173/#workspace. Paste sources, drop TXT or text-based PDF files onto the upload area, or choose one of three examples. Enter an answer, optionally review, edit, add, or remove claims, then select **Verify claims**. Choose hybrid, lexical, or semantic retrieval before starting. The first verification downloads model weights. Your documents and answer stay in the browser.

Search the evidence review by claim, source name, or passage. Filter by verdict, copy an individual quotation, or export the report as JSON, Markdown, or CSV. CSV includes the strongest retrieved passage per claim. The Benchmark view shows the measured comparison between retrieval methods.

For a multi-document example, load the Harbor Checkout incident or Cedar Archive procurement case. The incident separates first improvement from full recovery. The procurement case compares the signed agreement with a planning estimate and conflicting backup retention records. In Docs, download the ready-to-upload incident TXT or copy the sources, then copy the example answer into the workspace.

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

The engine segments sources and answers into sentences. BM25 ranks lexical matches, MiniLM embeddings rank semantic matches by cosine similarity, and reciprocal rank fusion combines both rankings. If a capitalized multiword name in a claim occurs in a source, retrieval focuses on sources with a literal name match. DeBERTa evaluates each retrieved passage as a premise paired with the claim as its hypothesis. Evidence that crosses the confidence thresholds determines support, contradiction, or conflicting evidence. Otherwise the result is insufficient evidence. Groundedness is the fraction of claims classified as supported.

The browser worker tries WebGPU when available. It checks support, contradiction, and neutrality on fixed examples before using the runtime, and falls back to WebAssembly when those checks or inference fail. The API loads the same ONNX weights through Transformers.js in Node.js.

## Evaluation

Run `pnpm benchmark` to regenerate [measured results](benchmarks/results.json) on 33 synthetic claims. The set includes three location substitutions alongside numerical and date contradictions, paraphrases, negation, and missing information. Each retrieval method uses the same name restriction and NLI model. Recall@4 and MRR use the 28 claims with a labelled evidence passage. Macro F1 averages the three expected verdict classes.

| Retrieval | Recall@4 | MRR | Accuracy | Macro F1 |
| --- | ---: | ---: | ---: | ---: |
| Lexical | 100% | 0.866 | 90.9% | 0.941 |
| Semantic | 100% | 0.887 | 90.9% | 0.941 |
| Hybrid | 100% | 0.839 | 90.9% | 0.941 |

On the original 30 claims, hybrid verdict accuracy rose from 50% to 90% after adding the name restriction. All three methods still marked three supported location claims as conflicting. The benchmark records individual errors and warm Node.js timings. The small synthetic dataset includes cases that informed the retrieval change and cannot establish general accuracy.

## Limitations

Sentence extraction can leave compound claims intact. The optional SmolLM2 download proposes splits of independent factual clauses. CitationGuard accepts only splits that retain the original wording and order, with allowance for punctuation and a coordinating `and`. Edit the remaining compound claims for clearer verdicts. Literal name matching can miss sources that use aliases. The browser needs initial network access for model weights, and device capabilities and storage affect performance. Scanned PDFs require text extraction upstream. CitationGuard evaluates support within the supplied documents.

See the [technical interview guide](docs/interview-guide.md) for design tradeoffs.
