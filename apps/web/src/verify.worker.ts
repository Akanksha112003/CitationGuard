import { extractClaims, verify, VERIFIED_MODELS, type ExtractedClaim, type RetrievalMethod, type SourceDocument } from '@citationguard/engine';
import { loadClaimExtractor, loadModels, type ModelProgress } from '@citationguard/engine/models';

let models: ReturnType<typeof loadModels> | undefined;
let extractor: ReturnType<typeof loadClaimExtractor> | undefined;
let backend = 'WebAssembly';
const progress = (text: string, detail?: string) => self.postMessage({ type: 'status', text, detail });
const purposes: Readonly<Record<string, string>> = {
  [VERIFIED_MODELS.embedding]: 'Finds relevant passages, including passages that use different wording.',
  [VERIFIED_MODELS.nli]: 'Checks whether each passage supports or contradicts a claim.',
  [VERIFIED_MODELS.llm]: 'Suggests ways to split a sentence into individual claims.',
};

function modelProgress(event: ModelProgress) {
  if (event.status !== 'initiate' && event.status !== 'progress') return;
  const reason = purposes[event.name];
  if (!reason) return;
  const percent = event.status === 'progress' && Number.isFinite(event.progress)
    ? ' · ' + event.file.split('/').at(-1) + ' ' + Math.min(100, Math.round(event.progress)) + '%' : '…';
  progress('Preparing ' + event.name + percent, reason +
    ' The first use downloads this model to your browser. It is reused while your browser keeps the cached files.');
}

async function selectVerificationModels() {
  if ('gpu' in navigator) {
    try {
      const model = await loadModels('webgpu', modelProgress);
      const passage = 'Project Atlas employed 12 engineers in 2022.';
      const cases = [
        ['Atlas employed 12 engineers in 2022.', 'entailment'],
        ['Atlas employed 15 engineers in 2022.', 'contradiction'],
        ['Atlas opened a branch in Italy in 2022.', 'neutral'],
      ] as const;
      for (const [claim, label] of cases) {
        const scores = await model.nli.classify(passage, claim);
        if (scores[label] < 0.8) throw new Error('WebGPU model failed its startup check.');
      }
      backend = 'WebGPU';
      return model;
    } catch {
      progress('WebGPU could not run reliably. Loading WebAssembly…');
    }
  }
  return loadModels('wasm', modelProgress);
}

type Task =
  | { type: 'extract'; answer: string }
  | { type: 'verify'; documents: SourceDocument[]; answer: string; claims: ExtractedClaim[]; retrieval: RetrievalMethod };

self.onmessage = async ({ data }: MessageEvent<Task>) => {
  if (data.type === 'extract') {
    try {
      extractor ??= loadClaimExtractor('wasm', modelProgress);
      const extract = await extractor;
      progress('Extracting claims…');
      const claims = await extract(data.answer);
      const notice = claims.some(claim => claim.method === 'smollm2') ? 'Review the proposed claim splits.'
        : 'No proposed split passed validation. You can edit the extracted claims.';
      self.postMessage({ type: 'claims', claims, notice });
    } catch {
      extractor = undefined;
      self.postMessage({ type: 'claims', claims: extractClaims(data.answer),
        notice: 'SmolLM2 could not run. Loaded the deterministic claims.' });
    }
    return;
  }
  try {
    models ??= selectVerificationModels();
    const { nli, embedding } = await models;
    progress('Verifying claims…');
    let report;
    try {
      report = await verify(data.documents, data.answer, data.claims, nli, embedding, data.retrieval, backend);
    } catch (error) {
      if (backend !== 'WebGPU') throw error;
      backend = 'WebAssembly';
      progress('Retrying verification with WebAssembly…');
      models = loadModels('wasm', modelProgress);
      const fallback = await models;
      report = await verify(data.documents, data.answer, data.claims, fallback.nli, fallback.embedding, data.retrieval, backend);
    }
    self.postMessage({ type: 'report', report });
  } catch (error) {
    models = undefined;
    backend = 'WebAssembly';
    self.postMessage({ type: 'error', text: error instanceof Error ? error.message : String(error) });
  }
};
