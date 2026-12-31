import { pipeline, type ProgressInfo } from '@huggingface/transformers';
import { VERIFIED_MODELS } from './types/index.js';
import { extractClaims } from './verify.js';

export function validateClaimSplit(sentence: string, output: string): string[] {
  let proposed: unknown;
  try {
    proposed = JSON.parse(output.trim());
  } catch {
    const list = /^\[(.+)\]$/u.exec(output.trim());
    if (!list) return [sentence];
    proposed = list[1].split(',').map(item => item.trim());
  }
  if (!Array.isArray(proposed) || proposed.length < 2 || proposed.length > 6) return [sentence];
  const normalize = (text: string) => text.match(/[\p{L}\p{N}\p{Sc}%]+/gu)?.join(' ') ?? '';
  let offset = 0;
  const claims: string[] = [];
  for (const candidate of proposed) {
    if (typeof candidate !== 'string' || normalize(candidate).split(' ').length < 3) return [sentence];
    const text = candidate.trim();
    const index = sentence.indexOf(text, offset);
    const separator = sentence.slice(offset, index);
    if (index === -1 || !/^[\s,;:.]*(?:and\s+)?$/iu.test(separator)) return [sentence];
    claims.push(text);
    offset = index + text.length;
  }
  return /[^\s,;:.!?]/u.test(sentence.slice(offset)) ? [sentence] : claims;
}

export async function loadClaimExtractor(device?: 'wasm', progress_callback?: (event: ProgressInfo) => void) {
  const generator = await pipeline('text-generation', VERIFIED_MODELS.llm, {
    device, dtype: 'q4', progress_callback,
  });
  return async (answer: string) => {
    const claims = [];
    for (const original of extractClaims(answer)) {
      let texts = [original.text];
      if (/[,;]|\band\b/u.test(original.text) && original.text.length <= 500) {
        const output = await generator([
          { role: 'system', content: 'Split independent factual clauses into a JSON array of exact substrings. Keep every word in order. If a clause would need extra words, keep the sentence intact. Output only the JSON array.' },
          { role: 'user', content: original.text },
        ], { max_new_tokens: 120, do_sample: false, return_full_text: false });
        const result = output[0] as { generated_text?: unknown };
        const generated = result.generated_text;
        const message = Array.isArray(generated) ? generated.at(-1) : undefined;
        const payload = typeof generated === 'string' ? generated
          : message?.role === 'assistant' && typeof message.content === 'string' ? message.content : undefined;
        if (payload) texts = validateClaimSplit(original.text, payload);
      }
      for (const text of texts) {
        claims.push({ ...original, text, id: String(claims.length + 1),
          method: texts.length > 1 ? 'smollm2' as const : original.method });
      }
    }
    return claims;
  };
}
