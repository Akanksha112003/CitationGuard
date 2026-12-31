import { expect, it } from 'vitest';
import { chunkDocuments, extractClaims, verify } from '../src/index.js';

it('preserves quotations and distinguishes contradiction from missing evidence', async () => {
  const text = '  Atlas launched with 12 engineers.  ';
  const documents = [{ id: 'atlas', name: 'Atlas notes', text }];
  const [chunk] = chunkDocuments(documents);
  expect(text.slice(chunk.startOffset, chunk.endOffset)).toBe(chunk.text);
  const answer = 'Atlas launched with 12 engineers. Atlas launched with 15 engineers. Microsoft acquired Atlas.';
  const report = await verify(documents, answer, extractClaims(answer), {
    modelId: 'fixture',
    async classify(premise, hypothesis) {
      expect(premise).toBe(chunk.text);
      if (hypothesis.includes('12')) return { entailment: 0.95, contradiction: 0, neutral: 0.05 };
      if (hypothesis.includes('15')) return { entailment: 0, contradiction: 0.95, neutral: 0.05 };
      return { entailment: 0.05, contradiction: 0.05, neutral: 0.9 };
    },
  }, undefined, 'lexical');
  expect(report.results.map(item => item.verdict)).toEqual(['supported', 'contradicted', 'insufficient_evidence']);
  expect(report.summary.groundednessScore).toBe(1 / 3);
});
