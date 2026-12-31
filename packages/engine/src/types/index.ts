export type Verdict =
  | 'supported'
  | 'contradicted'
  | 'insufficient_evidence'
  | 'conflicting_evidence';

export type RetrievalMethod = 'lexical' | 'semantic' | 'hybrid';

export interface SourceDocument {
  id: string;
  name: string;
  text: string;
  pages?: Array<{ pageNumber: number; text: string }>;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  documentName: string;
  pageNumber?: number;
  text: string;
  index: number;
  startOffset: number;
  endOffset: number;
}

export interface ExtractedClaim {
  id: string;
  text: string;
  sourceSentence: string;
  method: 'deterministic' | 'smollm2';
}

export interface RetrievedEvidence {
  chunk: DocumentChunk;
  rank: number;
  score: number;
  method: RetrievalMethod;
  lexicalScore?: number;
  semanticScore?: number;
  rrfScore?: number;
}

export interface NliScores {
  entailment: number;
  contradiction: number;
  neutral: number;
}

export interface EvaluatedEvidence extends RetrievedEvidence {
  nli: NliScores;
  label: 'entailment' | 'contradiction' | 'neutral';
}

export interface ClaimVerificationResult {
  claim: ExtractedClaim;
  verdict: Verdict;
  explanation: string;
  bestEvidence?: EvaluatedEvidence;
  evidence: EvaluatedEvidence[];
  topScore: number;
}

export interface VerificationSummary {
  totalClaims: number;
  supportedCount: number;
  contradictedCount: number;
  insufficientEvidenceCount: number;
  conflictingEvidenceCount: number;
  groundednessScore: number;
  durationMs: number;
  retrievalMethod: RetrievalMethod;
  backendLabel: string;
  nliModel: string;
  embeddingModel?: string;
}

export interface VerificationReport {
  id: string;
  createdAt: string;
  answer: string;
  documents: Array<{ id: string; name: string; charCount: number; chunkCount: number }>;
  summary: VerificationSummary;
  results: ClaimVerificationResult[];
}

export interface EmbeddingProvider {
  readonly modelId: string;
  embed(texts: string[]): Promise<number[][]>;
}

export interface NliProvider {
  readonly modelId: string;
  classify(premise: string, hypothesis: string): Promise<NliScores>;
}

export interface VerificationThresholds {
  entailmentMin: number;
  contradictionMin: number;
  conflictMin: number;
  lexicalMinScore: number;
  semanticMinScore: number;
  topK: number;
  rrfK: number;
}

export const DEFAULT_THRESHOLDS: VerificationThresholds = {
  entailmentMin: 0.55,
  contradictionMin: 0.55,
  conflictMin: 0.5,
  lexicalMinScore: 0.1,
  semanticMinScore: 0.2,
  topK: 4,
  rrfK: 60,
};

export const VERIFIED_MODELS = {
  embedding: 'Xenova/all-MiniLM-L6-v2',
  nli: 'Xenova/nli-deberta-v3-xsmall',
  llm: 'HuggingFaceTB/SmolLM2-360M-Instruct',
} as const;
