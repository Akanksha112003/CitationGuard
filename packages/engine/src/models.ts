import { AutoModelForSequenceClassification, AutoTokenizer, pipeline } from '@huggingface/transformers';
import { VERIFIED_MODELS } from './types/index.js';
import type { EmbeddingProvider, NliProvider } from './types/index.js';

export async function loadModels(device?: 'webgpu' | 'wasm', status?: (message: string) => void) {
  const options = { device, dtype: 'q8' as const, progress_callback: (event: import('@huggingface/transformers').ProgressInfo) => {
    if (event.status === 'progress') status?.(event.file + ' · ' + Math.round(event.progress) + '%');
  } };
  const encoder = await pipeline('feature-extraction', VERIFIED_MODELS.embedding, options);
  const tokenizer = await AutoTokenizer.from_pretrained(VERIFIED_MODELS.nli, options);
  const classifier = await AutoModelForSequenceClassification.from_pretrained(VERIFIED_MODELS.nli, options);
  const embedding: EmbeddingProvider = {
    modelId: VERIFIED_MODELS.embedding,
    async embed(texts) {
      const vectors: number[][] = [];
      for (let start = 0; start < texts.length; start += 16) {
        const output = await encoder(texts.slice(start, start + 16), { pooling: 'mean', normalize: true });
        vectors.push(...output.tolist());
      }
      return vectors;
    },
  };
  const nli: NliProvider = {
    modelId: VERIFIED_MODELS.nli,
    async classify(premise, hypothesis) {
      const output = await classifier(tokenizer(premise, { text_pair: hypothesis, truncation: true, max_length: 512 }));
      const logits = (output.logits.tolist() as number[][])[0];
      const maximum = Math.max(...logits);
      const weights = logits.map(logit => Math.exp(logit - maximum));
      const sum = weights.reduce((total, weight) => total + weight, 0);
      return { contradiction: weights[0] / sum, entailment: weights[1] / sum, neutral: weights[2] / sum };
    },
  };
  return { embedding, nli };
}
export { loadClaimExtractor } from './smollm.js';
