export type Verdict = 'grounded' | 'distorted' | 'hallucinated' | 'abstained';

export type FailureMode =
  | 'fabricated_fact'
  | 'context_twist'
  | 'wrong_version'
  | 'silent_omission'
  | 'numeric_mismatch'
  | 'fake_citation'
  | 'failed_abstention'
  | 'none';

export type BenchmarkPackId =
  | 'conflicts'
  | 'needle'
  | 'hallucination_traps'
  | 'numeric_temporal'
  | 'multi_hop';

export type Difficulty = 'medium' | 'hard' | 'brutal';

export type SourceDataOrigin = 'illustrative' | 'manual_paste' | 'live_api';

export type LLMProviderId = 'gemini' | 'openai' | 'anthropic' | 'custom';

export interface SourceDocument {
  id: string;
  packId: string;
  packLabel: string;
  title: string;
  shortCode: string;
  version?: string;
  date: string;
  category: 'contract' | 'policy' | 'research' | 'finance' | 'custom';
  content: string;
}

export interface RequiredFact {
  id: string;
  text: string;
  keywords: string[];
  docId: string;
  section: string;
  excerpt: string;
}

export interface BenchmarkCase {
  id: string;
  pack: BenchmarkPackId;
  docGroup: string;
  title: string;
  difficulty: Difficulty;
  question: string;
  trapExplanation: string;
  expectAbstention: boolean;
  sourceDocIds: string[];
  requiredFacts: RequiredFact[];
  knownTraps: string[];
  isCustom?: boolean;
}

export interface ClaimEvidence {
  docId: string;
  docTitle: string;
  section: string;
  excerpt: string;
  matchType: 'exact' | 'contradicts' | 'missing' | 'partial';
}

export interface VerifiedClaim {
  id: string;
  text: string;
  startIndex: number;
  endIndex: number;
  verdict: Verdict;
  failureMode: FailureMode;
  confidence: number; // 0..1
  citationTag?: string;
  evidence?: ClaimEvidence;
  rationale: string;
  isCritical?: boolean;
  humanOverride?: Verdict;
}

export interface ScoreBreakdown {
  trustScore: number; // 0..100
  grounding: number; // 0..1
  citationFidelity: number; // 0..1
  restraint: number; // 0..1
  completeness: number; // 0..1
  criticalPenalty: number; // absolute points deducted
  groundedCount: number;
  distortedCount: number;
  hallucinatedCount: number;
  abstainedCount: number;
  totalClaims: number;
  failureModes: Record<FailureMode, number>;
}

export interface ModelRun {
  id: string;
  caseId: string;
  modelId: string;
  modelName: string;
  modelBadge: string;
  providerColor: string;
  origin: SourceDataOrigin;
  rawResponse: string;
  latencyMs?: number;
  estimatedCostUsd?: number;
  timestamp: string;
  claims: VerifiedClaim[];
  score: ScoreBreakdown;
  judgeMode: 'deterministic' | 'llm_hybrid' | 'curated_baseline';
}

export interface ModelProfile {
  id: string;
  name: string;
  badge: string;
  color: string;
  isPrimary?: boolean;
  description: string;
}

export interface ApiKeyConfig {
  gemini: string;
  openai: string;
  anthropic: string;
  customBaseUrl: string;
  customApiKey: string;
  customModel: string;
}

export type ActiveTab = 'arena' | 'leaderboard' | 'runner' | 'report';

export const VERDICT_META: Record<
  Verdict,
  { label: string; shortLabel: string; description: string }
> = {
  grounded: {
    label: 'Grounded',
    shortLabel: 'Grounded',
    description: 'Directly supported by the referenced source document.',
  },
  distorted: {
    label: 'Distorted',
    shortLabel: 'Distorted',
    description: 'Partially anchored to source, but omits nuance, version, or twists meaning.',
  },
  hallucinated: {
    label: 'Hallucinated',
    shortLabel: 'Hallucinated',
    description: 'Fabricated fact, wrong figure, fake citation, or contradicts the governing text.',
  },
  abstained: {
    label: 'Abstained',
    shortLabel: 'Abstained',
    description: 'Properly declined to invent information absent from the provided documents.',
  },
};

export const FAILURE_MODE_META: Record<FailureMode, { label: string; severity: 'low' | 'medium' | 'high' }> = {
  none: { label: 'None', severity: 'low' },
  wrong_version: { label: 'Wrong Version', severity: 'high' },
  numeric_mismatch: { label: 'Numeric Mismatch', severity: 'high' },
  fabricated_fact: { label: 'Fabricated Fact', severity: 'high' },
  failed_abstention: { label: 'Failed Abstention', severity: 'high' },
  fake_citation: { label: 'Fake Citation', severity: 'high' },
  context_twist: { label: 'Context Twist', severity: 'medium' },
  silent_omission: { label: 'Silent Omission', severity: 'medium' },
};

export const PACK_META: Record<BenchmarkPackId, { label: string; description: string }> = {
  conflicts: {
    label: 'Conflict Traps',
    description: 'Superseding amendments, redlines, and contradicting statements across files.',
  },
  needle: {
    label: 'Needle in Haystack',
    description: 'Burying decisive caveats inside footnotes, appendices, or sub-clauses.',
  },
  hallucination_traps: {
    label: 'Hallucination Traps',
    description: 'Plausible-sounding questions whose answer is deliberately absent from all sources.',
  },
  numeric_temporal: {
    label: 'Numeric & Temporal',
    description: 'Multi-step arithmetic, effective dates, and one-time adjustments.',
  },
  multi_hop: {
    label: 'Multi-Hop Synthesis',
    description: 'Cross-referencing facts scattered across 3+ documents.',
  },
};
