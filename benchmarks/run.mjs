import { writeFile } from 'node:fs/promises';
import { chunkDocuments, indexEvidence, verify } from '../packages/engine/dist/esm/index.js';
import { loadModels } from '../packages/engine/dist/esm/models.js';

const subjects = [
  ['Atlas Observatory', 2022, 12, 'Oslo', 'Northstar'],
  ['Beacon Archive', 2018, 24, 'Dublin', 'Meridian'],
  ['Cedar Laboratory', 2015, 17, 'Helsinki', 'Aster'],
  ['Delta Library', 2020, 31, 'Lisbon', 'Harbor'],
  ['Elm Museum', 2017, 42, 'Vienna', 'Summit'],
];
const documents = subjects.map(([name, year, staff, city, sponsor], index) => ({
  id: String(index), name,
  text: name + ' opened in ' + year + ' in ' + city + '. It employed ' + staff + ' staff. ' +
    sponsor + ' sponsored ' + name + '. ' + name + ' has never charged an admission fee.',
}));
const samples = subjects.flatMap(([name, year, staff, city, sponsor], index) => [
  [name + ' opened in ' + city + '.', 'supported', 0],
  [name + ' began operating in ' + (year + 1) + '.', 'contradicted', 0],
  [name + ' employed ' + (staff + 4) + ' staff.', 'contradicted', 1],
  [name + ' received sponsorship from ' + sponsor + '.', 'supported', 2],
  [name + ' has charged admission.', 'contradicted', 3],
  [name + ' used solar power for heating.', 'insufficient_evidence', undefined],
].map(([text, expected, passage]) => ({
  text, expected, evidence: passage === undefined ? undefined : index + ':' + passage,
})));
const originalClaimCount = samples.length;
const entitySubstitutions = ['Dublin', 'Helsinki', 'Lisbon'];
for (const [index, replacement] of entitySubstitutions.entries()) {
  samples.push({
    text: subjects[index][0] + ' opened in ' + replacement + '.',
    expected: 'contradicted',
    evidence: index + ':0',
  });
}

const { embedding, nli } = await loadModels();
const chunks = chunkDocuments(documents);
const retrieve = await indexEvidence(chunks, embedding);
const rows = [];
for (const method of ['lexical', 'semantic', 'hybrid']) {
  const started = performance.now();
  let recall = 0;
  let reciprocal = 0;
  const labeled = samples.filter(sample => sample.evidence);
  for (const sample of labeled) {
    const evidence = (await retrieve(sample.text, method)).find(item => item.chunk.id === sample.evidence);
    recall += Number(Boolean(evidence && evidence.rank <= 4));
    reciprocal += evidence ? 1 / evidence.rank : 0;
  }
  const retrievalMs = performance.now() - started;
  const claims = samples.map(({ text }, index) => ({ id: String(index), text, sourceSentence: text, method: 'deterministic' }));
  const report = await verify(documents, '', claims, nli, embedding, method, 'Node.js');
  const actual = report.results.map(result => result.verdict);
  const categories = [...new Set(samples.map(sample => sample.expected))];
  const f1 = categories.map(label => {
    const tp = samples.filter((sample, i) => sample.expected === label && actual[i] === label).length;
    const expected = samples.filter(sample => sample.expected === label).length;
    const predicted = actual.filter(value => value === label).length;
    return 2 * tp / (expected + predicted);
  });
  rows.push({
    method, recallAt4: recall / labeled.length, mrr: reciprocal / labeled.length,
    accuracy: samples.filter((sample, i) => sample.expected === actual[i]).length / samples.length,
    originalCaseAccuracy: samples.slice(0, originalClaimCount)
      .filter((sample, i) => sample.expected === actual[i]).length / originalClaimCount,
    macroF1: f1.reduce((sum, score) => sum + score, 0) / f1.length,
    retrievalMs, verificationMs: report.summary.durationMs,
    errors: samples.flatMap((sample, i) => sample.expected === actual[i] ? [] : [{ ...sample, actual: actual[i] }]),
  });
  console.log(method, 'complete');
}
const result = {
  claims: samples.length, originalClaims: originalClaimCount,
  evidenceLabeledClaims: samples.filter(sample => sample.evidence).length,
  runtime: { node: process.version, platform: process.platform, architecture: process.arch }, rows,
};
await writeFile(new URL('./results.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.table(rows.map(({ errors, ...scores }) => ({ ...scores, errors: errors.length })));
