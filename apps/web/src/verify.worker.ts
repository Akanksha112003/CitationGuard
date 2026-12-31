import { verify, type ExtractedClaim, type SourceDocument } from '@citationguard/engine';
import { loadModels } from '@citationguard/engine/models';

let models: ReturnType<typeof loadModels> | undefined;
const progress = (text: string) => self.postMessage({ type: 'status', text });

self.onmessage = async ({ data }: MessageEvent<{ documents: SourceDocument[]; answer: string; claims: ExtractedClaim[] }>) => {
  try {
    models ??= loadModels('wasm', progress);
    const { nli, embedding } = await models;
    progress('Verifying claims…');
    const report = await verify(data.documents, data.answer, data.claims, nli, embedding, 'hybrid', 'WebAssembly');
    self.postMessage({ type: 'report', report });
  } catch (error) {
    models = undefined;
    self.postMessage({ type: 'error', text: error instanceof Error ? error.message : String(error) });
  }
};
