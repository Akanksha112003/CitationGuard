import { DEFAULT_THRESHOLDS } from './types/index.js';
import type {
  DocumentChunk, EmbeddingProvider, ExtractedClaim, NliProvider, RetrievalMethod,
  SourceDocument, VerificationReport, EvaluatedEvidence, Verdict,
} from './types/index.js';

export function extractClaims(answer: string): ExtractedClaim[] {
  return Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(answer))
    .flatMap(({ segment }) => segment.trim().split(/;\s+|\n+/).map(text => ({
      text: text.replace(/^\s*(?:[-•]|\d+[.)])\s+/, '').trim(),
      sourceSentence: segment.trim(),
    })))
    .filter(({ text }) => /\p{L}/u.test(text))
    .map((claim, index) => ({ ...claim, id: String(index + 1), method: 'deterministic' }));
}

export function chunkDocuments(documents: SourceDocument[]): DocumentChunk[] {
  return documents.flatMap(document => {
    const chunks: DocumentChunk[] = [];
    for (const page of document.pages ?? [{ text: document.text, pageNumber: undefined }]) {
      for (const { segment, index } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(page.text)) {
        const start = index + segment.length - segment.trimStart().length;
        const end = index + segment.trimEnd().length;
        for (let offset = start; offset < end; offset += 640) {
          const limit = Math.min(offset + 800, end);
          chunks.push({
            id: document.id + ':' + chunks.length, documentId: document.id,
            documentName: document.name, pageNumber: page.pageNumber, index: chunks.length,
            text: page.text.slice(offset, limit), startOffset: offset, endOffset: limit,
          });
          if (limit === end) break;
        }
      }
    }
    return chunks;
  });
}

const tokens = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

export function cosine(a: number[], b: number[]) {
  const norm = Math.hypot(...a) * Math.hypot(...b);
  return norm ? a.reduce((sum, x, index) => sum + x * b[index], 0) / norm : 0;
}

export async function indexEvidence(chunks: DocumentChunk[], embedding?: EmbeddingProvider) {
  const terms = chunks.map(chunk => tokens(chunk.text));
  const documentTerms = new Map<string, string>();
  for (const [index, chunk] of chunks.entries()) {
    const previous = documentTerms.get(chunk.documentId) ?? ' ';
    documentTerms.set(chunk.documentId, previous + terms[index].join(' ') + ' ');
  }
  const avg = terms.reduce((sum, words) => sum + words.length, 0) / chunks.length || 1;
  const counts = terms.map(words => {
    const map = new Map<string, number>();
    for (const word of words) map.set(word, (map.get(word) ?? 0) + 1);
    return map;
  });
  const vectors = embedding && chunks.length ? await embedding.embed(chunks.map(chunk => chunk.text)) : [];
  return async (claim: string, method: RetrievalMethod) => {
    const query = [...new Set(tokens(claim))];
    const names = Array.from(claim.matchAll(/\p{Lu}[\p{L}\p{N}]*(?:[ \t]+\p{Lu}[\p{L}\p{N}]*)+/gu),
      ([name]) => ' ' + tokens(name).join(' ') + ' ');
    const matchingDocs = new Set(Array.from(documentTerms).filter(([, contents]) =>
      names.some(name => contents.includes(name))).map(([id]) => id));
    const eligible = (index: number) => !matchingDocs.size || matchingDocs.has(chunks[index].documentId);
    const idf = query.map(word => {
      const df = counts.filter(map => map.has(word)).length;
      return Math.log1p((chunks.length - df + 0.5) / (df + 0.5));
    });
    const lexical = counts.map((map, index) => query.reduce((sum, word, i) => {
      const tf = map.get(word) ?? 0;
      return sum + idf[i] * tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * terms[index].length / avg));
    }, 0));
    const vector = method !== 'lexical' && vectors.length && embedding ? (await embedding.embed([claim]))[0] : undefined;
    const semantic = vectors.map(item => vector ? cosine(item, vector) : 0);
    const rank = (scores: number[], minimum: number) => new Map(scores.map((score, index) => ({ score, index }))
      .filter(item => item.score >= minimum && eligible(item.index)).sort((a, b) => b.score - a.score)
      .map(({ index }, position) => [index, position + 1]));
    const lex = rank(lexical, DEFAULT_THRESHOLDS.lexicalMinScore);
    const sem = rank(semantic, DEFAULT_THRESHOLDS.semanticMinScore);
    const rrf = (position?: number) => position ? 1 / (DEFAULT_THRESHOLDS.rrfK + position) : 0;
    return chunks.map((chunk, index) => {
      const rrfScore = rrf(lex.get(index)) + rrf(sem.get(index));
      const score = method === 'lexical' ? (lex.has(index) ? lexical[index] : 0)
        : method === 'semantic' ? (sem.has(index) ? semantic[index] : 0) : rrfScore;
      return { chunk, method, score, lexicalScore: lexical[index], semanticScore: semantic[index], rrfScore };
    }).filter(item => item.score > 0).sort((a, b) => b.score - a.score)
      .map((item, index) => ({ ...item, rank: index + 1 }));
  };
}

export async function verify(
  documents: SourceDocument[], answer: string, claims: ExtractedClaim[], nli: NliProvider,
  embedding?: EmbeddingProvider, method: RetrievalMethod = 'hybrid', backendLabel = 'Local',
): Promise<VerificationReport> {
  const start = performance.now();
  const chunks = chunkDocuments(documents);
  const retrieve = await indexEvidence(chunks, method === 'lexical' ? undefined : embedding);
  const results: VerificationReport['results'] = [];
  for (const claim of claims) {
    const evidence: EvaluatedEvidence[] = [];
    for (const item of (await retrieve(claim.text, method)).slice(0, DEFAULT_THRESHOLDS.topK)) {
      const scores = await nli.classify(item.chunk.text, claim.text);
      const label = scores.entailment >= DEFAULT_THRESHOLDS.entailmentMin && scores.entailment > scores.contradiction
        ? 'entailment' : scores.contradiction >= DEFAULT_THRESHOLDS.contradictionMin && scores.contradiction > scores.entailment
          ? 'contradiction' : 'neutral';
      evidence.push({ ...item, nli: scores, label });
    }
    const support = evidence.filter(item => item.label === 'entailment').sort((a, b) => b.nli.entailment - a.nli.entailment)[0];
    const contradiction = evidence.filter(item => item.label === 'contradiction').sort((a, b) => b.nli.contradiction - a.nli.contradiction)[0];
    const verdict: Verdict = support && contradiction ? 'conflicting_evidence' : support ? 'supported'
      : contradiction ? 'contradicted' : 'insufficient_evidence';
    const explanation = {
      supported: 'A retrieved passage supports this claim.',
      contradicted: 'A retrieved passage contradicts this claim.',
      conflicting_evidence: 'Retrieved passages both support and contradict this claim.',
      insufficient_evidence: 'Retrieved passages did not establish support or contradiction.',
    }[verdict];
    results.push({ claim, evidence, verdict, explanation, bestEvidence: support ?? contradiction ?? evidence[0],
      topScore: Math.max(support?.nli.entailment ?? 0, contradiction?.nli.contradiction ?? 0) });
  }
  const count = (verdict: Verdict) => results.filter(result => result.verdict === verdict).length;
  const supportedCount = count('supported');
  return {
    id: globalThis.crypto.randomUUID(), createdAt: new Date().toISOString(), answer, results,
    documents: documents.map(doc => ({ id: doc.id, name: doc.name, charCount: doc.text.length,
      chunkCount: chunks.filter(chunk => chunk.documentId === doc.id).length })),
    summary: {
      totalClaims: claims.length, supportedCount, contradictedCount: count('contradicted'),
      insufficientEvidenceCount: count('insufficient_evidence'), conflictingEvidenceCount: count('conflicting_evidence'),
      groundednessScore: claims.length ? supportedCount / claims.length : 0,
      durationMs: performance.now() - start, retrievalMethod: method, backendLabel,
      nliModel: nli.modelId, embeddingModel: embedding?.modelId,
    },
  };
}
