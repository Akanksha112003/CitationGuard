import { expect, it } from 'vitest';
import { validateClaimSplit } from '../src/smollm.js';

it('accepts faithful splits and rejects edits or omissions', () => {
  const sentence = 'Atlas opened in 2022, and Beacon opened in 2023.';
  expect(validateClaimSplit(sentence, '[Atlas opened in 2022, Beacon opened in 2023]'))
    .toEqual(['Atlas opened in 2022', 'Beacon opened in 2023']);
  expect(validateClaimSplit(sentence, '["Atlas opened in 2022", "Beacon opened in 2024"]'))
    .toEqual([sentence]);
  const negated = 'Atlas did not open in 2022, and Beacon opened in 2023.';
  expect(validateClaimSplit(negated, '[Atlas opened in 2022, Beacon opened in 2023]'))
    .toEqual([negated]);
});
