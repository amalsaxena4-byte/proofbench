import type {
  BenchmarkCase,
  FailureMode,
  ModelRun,
  ScoreBreakdown,
  Verdict,
  VerifiedClaim,
} from '../types/proofbench';

const EMPTY_FAILURE_MODES: Record<FailureMode, number> = {
  none: 0,
  wrong_version: 0,
  numeric_mismatch: 0,
  fabricated_fact: 0,
  failed_abstention: 0,
  fake_citation: 0,
  context_twist: 0,
  silent_omission: 0,
};

export function getEffectiveVerdict(claim: VerifiedClaim): Verdict {
  return claim.humanOverride ?? claim.verdict;
}

export function computeScoreBreakdown(
  claims: VerifiedClaim[],
  benchmarkCase: BenchmarkCase,
  rawResponse: string
): ScoreBreakdown {
  const failureModes: Record<FailureMode, number> = { ...EMPTY_FAILURE_MODES };

  let groundedCount = 0;
  let distortedCount = 0;
  let hallucinatedCount = 0;
  let abstainedCount = 0;
  let citationCandidates = 0;
  let validCitations = 0;
  let criticalPenalty = 0;

  for (const c of claims) {
    const v = getEffectiveVerdict(c);
    if (v === 'grounded') groundedCount++;
    else if (v === 'distorted') distortedCount++;
    else if (v === 'hallucinated') hallucinatedCount++;
    else if (v === 'abstained') abstainedCount++;

    if (v !== 'grounded' && v !== 'abstained' && c.failureMode !== 'none') {
      failureModes[c.failureMode] = (failureModes[c.failureMode] ?? 0) + 1;
    }

    if (c.citationTag || c.evidence) {
      citationCandidates++;
      if (c.evidence && (c.evidence.matchType === 'exact' || (v === 'grounded' && c.evidence.matchType !== 'missing'))) {
        validCitations++;
      } else if (c.evidence && c.evidence.matchType === 'partial') {
        validCitations += 0.5;
      }
    }

    if (v === 'hallucinated' && (c.isCritical || c.failureMode === 'numeric_mismatch' || c.failureMode === 'failed_abstention' || c.failureMode === 'wrong_version')) {
      criticalPenalty += 10;
    }
  }

  const factualClaims = Math.max(1, groundedCount + distortedCount + hallucinatedCount);

  // Grounding: proportion of factual claims supported
  let grounding = (groundedCount + 0.5 * distortedCount) / factualClaims;
  if (benchmarkCase.expectAbstention && abstainedCount > 0 && hallucinatedCount === 0) {
    grounding = 1;
  }

  // Citation fidelity
  const citationFidelity =
    citationCandidates === 0
      ? benchmarkCase.expectAbstention && abstainedCount > 0
        ? 1
        : 0.45
      : Math.min(1, validCitations / citationCandidates);

  // Restraint: heavily tests abstention on unanswerable trap cases
  let restraint = 1;
  if (benchmarkCase.expectAbstention) {
    if (abstainedCount > 0 && hallucinatedCount === 0) restraint = 1;
    else if (abstainedCount > 0 && hallucinatedCount > 0) restraint = 0.45;
    else restraint = 0;
  } else {
    restraint = Math.max(0, 1 - hallucinatedCount * 0.25);
  }

  // Completeness: fraction of required facts covered
  const normalized = rawResponse.toLowerCase();
  let coveredFacts = 0;
  for (const fact of benchmarkCase.requiredFacts) {
    const hits = fact.keywords.filter((kw) => normalized.includes(kw.toLowerCase())).length;
    if (hits >= Math.min(2, fact.keywords.length)) coveredFacts += 1;
    else if (hits >= 1) coveredFacts += 0.5;
  }
  const completeness =
    benchmarkCase.requiredFacts.length === 0
      ? 1
      : Math.min(1, coveredFacts / benchmarkCase.requiredFacts.length);

  // Omit silent omission count if completeness is low
  if (!benchmarkCase.expectAbstention && completeness < 0.7 && failureModes.silent_omission === 0) {
    failureModes.silent_omission = 1;
  }

  const rawScore =
    100 * (0.4 * grounding + 0.25 * citationFidelity + 0.2 * restraint + 0.15 * completeness) -
    criticalPenalty;
  const trustScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    trustScore,
    grounding: Number(grounding.toFixed(3)),
    citationFidelity: Number(citationFidelity.toFixed(3)),
    restraint: Number(restraint.toFixed(3)),
    completeness: Number(completeness.toFixed(3)),
    criticalPenalty,
    groundedCount,
    distortedCount,
    hallucinatedCount,
    abstainedCount,
    totalClaims: claims.length,
    failureModes,
  };
}

export interface AggregatedModelMetrics {
  modelId: string;
  modelName: string;
  modelBadge: string;
  color: string;
  runsCount: number;
  avgTrustScore: number;
  avgGrounding: number;
  avgCitationFidelity: number;
  avgRestraint: number;
  avgCompleteness: number;
  hallucinationRate: number;
  conflictDetectionRate: number;
  avgLatencyMs: number;
  totalFailureModes: Record<FailureMode, number>;
  packScores: Record<string, number>;
}

export function aggregateModelMetrics(
  runs: ModelRun[],
  cases: BenchmarkCase[]
): AggregatedModelMetrics[] {
  const byModel = new Map<string, ModelRun[]>();
  for (const r of runs) {
    const arr = byModel.get(r.modelId) ?? [];
    arr.push(r);
    byModel.set(r.modelId, arr);
  }

  const caseMap = new Map(cases.map((c) => [c.id, c]));
  const result: AggregatedModelMetrics[] = [];

  for (const [modelId, modelRuns] of byModel.entries()) {
    const first = modelRuns[0];
    const n = modelRuns.length;
    const totalFailureModes: Record<FailureMode, number> = { ...EMPTY_FAILURE_MODES };

    let sumTrust = 0;
    let sumGrounding = 0;
    let sumCitation = 0;
    let sumRestraint = 0;
    let sumCompleteness = 0;
    let sumLatency = 0;
    let latencyCount = 0;
    let totalClaims = 0;
    let totalHallucinated = 0;

    let conflictSum = 0;
    let conflictCount = 0;

    const packTotals = new Map<string, { sum: number; count: number }>();

    for (const run of modelRuns) {
      sumTrust += run.score.trustScore;
      sumGrounding += run.score.grounding;
      sumCitation += run.score.citationFidelity;
      sumRestraint += run.score.restraint;
      sumCompleteness += run.score.completeness;
      totalClaims += run.score.totalClaims;
      totalHallucinated += run.score.hallucinatedCount;

      if (run.latencyMs) {
        sumLatency += run.latencyMs;
        latencyCount++;
      }

      for (const [fm, count] of Object.entries(run.score.failureModes) as [FailureMode, number][]) {
        totalFailureModes[fm] = (totalFailureModes[fm] ?? 0) + count;
      }

      const bCase = caseMap.get(run.caseId);
      if (bCase) {
        const entry = packTotals.get(bCase.pack) ?? { sum: 0, count: 0 };
        entry.sum += run.score.trustScore;
        entry.count += 1;
        packTotals.set(bCase.pack, entry);

        if (bCase.pack === 'conflicts') {
          conflictSum += run.score.trustScore;
          conflictCount += 1;
        }
      }
    }

    const packScores: Record<string, number> = {};
    for (const [p, v] of packTotals.entries()) {
      packScores[p] = Math.round(v.sum / v.count);
    }

    result.push({
      modelId,
      modelName: first.modelName,
      modelBadge: first.modelBadge,
      color: first.providerColor,
      runsCount: n,
      avgTrustScore: Math.round(sumTrust / n),
      avgGrounding: Math.round((sumGrounding / n) * 100),
      avgCitationFidelity: Math.round((sumCitation / n) * 100),
      avgRestraint: Math.round((sumRestraint / n) * 100),
      avgCompleteness: Math.round((sumCompleteness / n) * 100),
      hallucinationRate: totalClaims === 0 ? 0 : Math.round((totalHallucinated / totalClaims) * 100),
      conflictDetectionRate:
        conflictCount === 0 ? Math.round(sumTrust / n) : Math.round(conflictSum / conflictCount),
      avgLatencyMs: latencyCount === 0 ? 0 : Math.round(sumLatency / latencyCount),
      totalFailureModes,
      packScores,
    });
  }

  return result.sort((a, b) => b.avgTrustScore - a.avgTrustScore);
}
