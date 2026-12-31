# CitationGuard interview guide

- **Retrieval.** BM25 rewards distinctive token overlap, which helps preserve names, dates, and identifiers. MiniLM can retrieve paraphrases via cosine similarity. Reciprocal rank fusion combines list positions without calibrating the two score scales.
- **Verification.** Semantic similarity measures relatedness. DeBERTa takes the actual evidence as a premise and the claim as a hypothesis, then estimates entailment, contradiction, and neutrality. Numerical disagreements can be highly similar in embedding space.
- **Uncertainty.** Insufficient evidence means the retrieved passages did not establish the claim or its contradiction. Conflicting evidence requires passages on both sides. Groundedness measures support within the corpus.
- **Local processing.** A browser worker runs quantized ONNX inference with Transformers.js. Model files are fetched on the first run and may be cached. Documents, answers, and citations remain in the browser.
- **Evaluation.** Recall@4 counts labelled passages retrieved in the top four. MRR averages reciprocal ranks. Accuracy counts exact verdict matches and macro F1 averages per-class F1. Compare both retrieval and classification because unrelated but similar passages can lower accuracy even when recall improves.
- **Claim extraction.** Deterministic segmentation is reproducible, and users can edit claims. SmolLM2 could help decompose compound statements, but a small generator can alter entities or quantities and omit clauses. It is future work and would require output validation.
- **NestJS.** The API provides local programmatic access to the same engine and model adapter. GitHub Pages serves the self-contained browser application.
- **Orchestration.** A sequential TypeScript pipeline makes the retrieval, inference, and aggregation steps explicit. LangChain and LangGraph are omitted because the project has no orchestration requirement beyond that pipeline.
