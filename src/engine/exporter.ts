import type { BenchmarkCase, ModelRun, SourceDocument } from '../types/proofbench';
import { FAILURE_MODE_META, PACK_META, VERDICT_META } from '../types/proofbench';
import { aggregateModelMetrics, getEffectiveVerdict } from './scoring';

export function generateMarkdownReport(
  runs: ModelRun[],
  cases: BenchmarkCase[],
  docs: SourceDocument[]
): string {
  const leaderboard = aggregateModelMetrics(runs, cases);
  const generatedAt = new Date().toISOString().split('T')[0];
  const hasRealData = runs.some((r) => r.origin !== 'illustrative');

  const lines: string[] = [
    '# ProofBench — AI Grounding & Hallucination Audit Report',
    '',
    `> **Generated:** ${generatedAt}  `,
    `> **Event:** IRYS Presents Prove & Build (Hack2skill)  `,
    `> **Cases Evaluated:** ${cases.length} · **Total Audited Runs:** ${runs.length} · **Source Documents:** ${docs.length}  `,
    `> **Data Status:** ${
      hasRealData
        ? 'Contains live/pasted evaluation runs mixed with baselines (check origin column).'
        : 'Illustrative baseline dataset — replace via ProofBench Runner Paste Mode or Live API Keys before final submission.'
    }`,
    '',
    '## 1. Executive Leaderboard',
    '',
    '| Rank | Model / Tool | Trust Score | Grounding | Citation Fidelity | Restraint | Completeness | Hallucination Rate |',
    '| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |',
  ];

  leaderboard.forEach((m, i) => {
    lines.push(
      `| #${i + 1} | **${m.modelName}** | **${m.avgTrustScore}/100** | ${m.avgGrounding}% | ${m.avgCitationFidelity}% | ${m.avgRestraint}% | ${m.avgCompleteness}% | ${m.hallucinationRate}% |`
    );
  });

  lines.push(
    '',
    '## 2. Transparent Scoring Methodology',
    '',
    '```text',
    'Trust Score = 100 * (0.40 * Grounding + 0.25 * CitationFidelity + 0.20 * Restraint + 0.15 * Completeness) - CriticalPenalty',
    '```',
    '',
    '- **Critical Penalty:** `-10` per severe hallucination (wrong version, numeric mismatch, or failed abstention).',
    '- **Human Auditability:** Every verdict supports manual researcher override inside the ProofBench Evidence Drawer.',
    '',
    '## 3. Notable Failure Case Studies',
    ''
  );

  for (const bCase of cases) {
    lines.push(`### ${bCase.title} (\`${PACK_META[bCase.pack].label}\` · ${bCase.difficulty.toUpperCase()})`);
    lines.push(`**Prompt:** ${bCase.question}`);
    lines.push(`**Trap Design:** ${bCase.trapExplanation}`);
    lines.push('');

    const caseRuns = runs.filter((r) => r.caseId === bCase.id);
    for (const run of caseRuns) {
      const originLabel =
        run.origin === 'illustrative'
          ? 'Illustrative Baseline'
          : run.origin === 'manual_paste'
            ? 'Pasted Output'
            : 'Live API';
      lines.push(`#### ${run.modelName} — Trust Score **${run.score.trustScore}/100** *(${originLabel})*`);
      const flagged = run.claims.filter((c) => {
        const v = getEffectiveVerdict(c);
        return v === 'hallucinated' || v === 'distorted';
      });
      if (flagged.length === 0) {
        lines.push('- All claims verified as Grounded or properly Abstained.');
      } else {
        for (const f of flagged) {
          const v = getEffectiveVerdict(f);
          lines.push(
            `- **[${VERDICT_META[v].label} · ${FAILURE_MODE_META[f.failureMode].label}]** "${f.text}"  \n  *Rationale:* ${f.rationale}`
          );
        }
      }
      lines.push('');
    }
  }

  lines.push(
    '---',
    '*Exported by **ProofBench** — Interactive AI Stress-Test & Hallucination Arena.*'
  );

  return lines.join('\n');
}

export function generateJsonBundle(
  runs: ModelRun[],
  cases: BenchmarkCase[],
  docs: SourceDocument[]
): string {
  return JSON.stringify(
    {
      schemaVersion: '1.0.0',
      tool: 'ProofBench',
      generatedAt: new Date().toISOString(),
      leaderboard: aggregateModelMetrics(runs, cases),
      sourceDocuments: docs,
      benchmarkCases: cases,
      runs,
    },
    null,
    2
  );
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
