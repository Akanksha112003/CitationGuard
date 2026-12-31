import { describe, expect, it } from 'vitest';
import { DEFAULT_THRESHOLDS, ENGINE_VERSION, VERIFIED_MODELS } from '../src/index.js';

describe('@citationguard/engine foundation', () => {
  it('exports verified model identifiers and default thresholds', () => {
    expect(ENGINE_VERSION).toBe('0.1.0');
    expect(VERIFIED_MODELS.embedding).toBe('Xenova/all-MiniLM-L6-v2');
    expect(VERIFIED_MODELS.nli).toBe('Xenova/nli-deberta-v3-xsmall');
    expect(VERIFIED_MODELS.llm).toBe('HuggingFaceTB/SmolLM2-360M-Instruct');
    expect(DEFAULT_THRESHOLDS.topK).toBeGreaterThan(0);
    expect(DEFAULT_THRESHOLDS.rrfK).toBe(60);
  });
});
