import { expect, it } from 'vitest';
import { chunkDocuments, extractClaims, indexEvidence, verify } from '../src/index.js';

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

it('keeps evidence about a named entity and retains the full corpus when the literal name is unavailable', async () => {
  const documents = [
    { id: 'atlas', name: 'Notes A', text: 'Atlas Observatory opened in Oslo. It employs 12 engineers.' },
    { id: 'beacon', name: 'Notes B', text: 'Beacon Observatory opened in Dublin. It employs 24 engineers.' },
  ];
  const retrieve = await indexEvidence(chunkDocuments(documents));
  const atlas = await retrieve('Atlas Observatory employs engineers.', 'lexical');
  expect(atlas.map(item => item.chunk.documentId)).toEqual(['atlas', 'atlas']);
  const unmatched = await retrieve('North Station employs engineers.', 'lexical');
  expect(new Set(unmatched.map(item => item.chunk.documentId))).toEqual(new Set(['atlas', 'beacon']));
});
