# CitationGuard

CitationGuard checks an answer against the documents you give it. It breaks the answer into claims, finds relevant passages, and shows a verdict and source quotes for each claim. You can use it to check an AI summary against a research paper, a report, or a set of meeting notes.

[Try the prefilled example](https://akanksha112003.github.io/CitationGuard/#workspace/interview) · [Open the workspace](https://akanksha112003.github.io/CitationGuard/#workspace) · [Read the user guide](https://akanksha112003.github.io/CitationGuard/#docs) · [Contact](https://akanksha112003.github.io/CitationGuard/#contact)

## Start here

1. Open the [prefilled example](https://akanksha112003.github.io/CitationGuard/#workspace/interview). It checks a draft executive summary against seven sample documents about a migration.
2. Click **Verify claims**. The first run downloads two models to your browser. MiniLM finds relevant passages, and DeBERTa checks how those passages relate to each claim. Your browser reuses the files while it keeps them cached.
3. Select a result to read its evidence. Try the backup retention claim. The runbook says **30 days**, while the production audit says **14 days**.

You can also download the example’s source TXT and copy its answer separately from the [user guide](https://akanksha112003.github.io/CitationGuard/#docs).

![CitationGuard in dark mode showing the Northstar report and conflicting backup records](docs/workspace-dark.png)

The [landing page also supports dark mode](docs/landing-dark.png).

## Check your own research paper

1. Drag a PDF or TXT file into **Source documents**, or paste the text. You can add multiple files.
2. Paste the answer or summary you want to check into **Answer and claims**. Use **Review claims** if you want to edit the statements before checking them.
3. Keep **Hybrid (recommended)** selected and click **Verify claims**. Select a result to see its quoted evidence and the PDF page number when available.

A complete paper works if the PDF is **15 MB or smaller per file** and has selectable text. Scanned papers need text recognition (OCR) first. Charts and image-only figures are outside the text check, and complex tables can lose their layout. Review the original page when a result depends on a figure or table.

## What the results mean

| Verdict | Meaning |
| --- | --- |
| Supported | A passage backs up the claim. |
| Contradicted | A passage says something incompatible with the claim. |
| Insufficient evidence | The supplied sources leave the question open. |
| Conflicting evidence | The retrieved passages disagree. |

**Groundedness** is the share of claims marked supported. CitationGuard considers the passages it can find in your documents. It can miss relevant context or misread a passage, so check the quotes before relying on an important result. You can search or filter the report, copy a quote, and export JSON, Markdown, or CSV.

## Privacy and offline use

The website processes your sources and answer in your browser. Once the app and model files are cached, you can use the same browser offline. Cache clearing or limited storage may require another download. Under **Local draft**, choose **Save current work** to keep one copy of your sources, answer, and claim edits in this browser. Restore it to replace the open workspace, or delete the saved copy while keeping the workspace open.

<details>
<summary>Technical setup, architecture, and benchmark</summary>

### Run locally

Use Node.js 22 and pnpm 12.31.0.

```bash
pnpm install --frozen-lockfile
pnpm --filter @citationguard/engine build
pnpm dev:web
```

Open http://localhost:5173. For the optional NestJS API, run `pnpm build` and `pnpm --filter @citationguard/api start`. Swagger is at http://localhost:3001/api/docs. The verification request accepts `answer` and `documents`, where each document contains `name` and `text`.

### Architecture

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

### Evaluation

Run `pnpm benchmark` to regenerate [measured results](benchmarks/results.json) on 33 synthetic claims. The set includes three location substitutions alongside numerical and date contradictions, paraphrases, negation, and missing information. Each retrieval method uses the same name restriction and NLI model. Recall@4 and MRR use the 28 claims with a labelled evidence passage. Macro F1 averages the three expected verdict classes.

| Retrieval | Recall@4 | MRR | Accuracy | Macro F1 |
| --- | ---: | ---: | ---: | ---: |
| Lexical | 100% | 0.866 | 90.9% | 0.941 |
| Semantic | 100% | 0.887 | 90.9% | 0.941 |
| Hybrid | 100% | 0.839 | 90.9% | 0.941 |

On the original 30 claims, hybrid verdict accuracy rose from 50% to 90% after adding the name restriction. All three methods still marked three supported location claims as conflicting. The benchmark records individual errors and warm Node.js timings. The small synthetic dataset includes cases that informed the retrieval change and cannot establish general accuracy.

See the [technical interview guide](docs/interview-guide.md) for design tradeoffs.

</details>
