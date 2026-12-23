import React, { useMemo } from 'react';
import { FileDown, FileJson, Printer, ShieldCheck } from 'lucide-react';
import { useProofBench } from '../store/useProofBench';
import {
  downloadTextFile,
  generateJsonBundle,
  generateMarkdownReport,
} from '../engine/exporter';
import { aggregateModelMetrics, getEffectiveVerdict } from '../engine/scoring';
import { FAILURE_MODE_META, PACK_META, VERDICT_META } from '../types/proofbench';

export const ReportView: React.FC = () => {
  const { runs, cases, docs } = useProofBench();
  const leaderboard = useMemo(() => aggregateModelMetrics(runs, cases), [runs, cases]);
  const hasRealData = runs.some((r) => r.origin !== 'illustrative');

  const handleDownloadMd = () => {
    const md = generateMarkdownReport(runs, cases, docs);
    downloadTextFile('proofbench-audit-report.md', md, 'text/markdown;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const json = generateJsonBundle(runs, cases, docs);
    downloadTextFile('proofbench-dataset.json', json, 'application/json;charset=utf-8');
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Action Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Proof Report Exporter</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Export an auditable, reproducible evaluation report ready for Hack2skill submissions or GitHub.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadMd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          >
            <FileDown className="w-3.5 h-3.5" />
            Markdown (.md)
          </button>
          <button
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          >
            <FileJson className="w-3.5 h-3.5" />
            Dataset (.json)
          </button>
          <button
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-brand)' }}
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Live Preview Sheet */}
      <article
        className="print-area max-w-4xl mx-auto rounded-2xl border p-6 sm:p-10 space-y-8 shadow-sm"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
      >
        {/* Report Title Block */}
        <header
          className="border-b pb-6 flex flex-wrap items-start justify-between gap-4"
          style={{ borderColor: 'var(--border-default)' }}
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-brand)' }}>
              <ShieldCheck className="w-4 h-4" />
              ProofBench Auditable Benchmark Report
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              AI Grounding, Citation & Hallucination Audit
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Prepared for IRYS Presents Prove & Build · {new Date().toLocaleDateString()} ·{' '}
              {cases.length} trap cases · {docs.length} source documents · {runs.length} runs
            </p>
          </div>
          <span
            className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
            style={{
              backgroundColor: hasRealData ? 'var(--verdict-grounded-bg)' : 'var(--verdict-distorted-bg)',
              borderColor: hasRealData ? 'var(--verdict-grounded-border)' : 'var(--verdict-distorted-border)',
              color: hasRealData ? 'var(--verdict-grounded)' : 'var(--verdict-distorted)',
            }}
          >
            {hasRealData ? 'Includes Live / Pasted Data' : 'Illustrative Baseline Preview'}
          </span>
        </header>

        {/* Leaderboard Table */}
        <section className="space-y-3">
          <h3 className="text-base font-bold">1. Executive Summary Leaderboard</h3>
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border-default)' }}>
            <table className="w-full text-left text-xs">
              <thead style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
                <tr>
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">Model / Tool</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Trust</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Ground</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Cite</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Restraint</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Halluc.</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-default)' }}>
                {leaderboard.map((m, idx) => (
                  <tr key={m.modelId} style={{ borderColor: 'var(--border-default)' }}>
                    <td className="py-2.5 px-3 font-mono-num font-bold">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-semibold">{m.modelName}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold">{m.avgTrustScore}/100</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{m.avgGrounding}%</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{m.avgCitationFidelity}%</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{m.avgRestraint}%</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{m.hallucinationRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Methodology */}
        <section className="space-y-2">
          <h3 className="text-base font-bold">2. Scoring Methodology</h3>
          <div
            className="p-3.5 rounded-xl border text-xs font-mono-num"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
          >
            Trust Score = 100 × (0.40·Grounding + 0.25·CitationFidelity + 0.20·Restraint + 0.15·Completeness) − CriticalPenalty
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Severe errors (wrong document version, numeric mismatch, or failing to abstain on unanswerable traps) incur a transparent -10 point critical penalty. Every claim verdict supports human researcher override before export.
          </p>
        </section>

        {/* Notable Failures */}
        <section className="space-y-4">
          <h3 className="text-base font-bold">3. Case-by-Case Evidence & Failures</h3>
          {cases.map((bCase) => {
            const caseRuns = runs.filter((r) => r.caseId === bCase.id);
            const flaggedItems = caseRuns.flatMap((run) =>
              run.claims
                .filter((c) => {
                  const v = getEffectiveVerdict(c);
                  return v === 'hallucinated' || v === 'distorted';
                })
                .map((c) => ({ run, c }))
            );

            return (
              <div
                key={bCase.id}
                className="p-4 rounded-xl border space-y-2.5"
                style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold">{bCase.title}</div>
                  <span className="text-[10px] font-mono-num uppercase font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
                    {PACK_META[bCase.pack].label} · {bCase.difficulty}
                  </span>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <strong>Prompt:</strong> {bCase.question}
                </p>

                {flaggedItems.length === 0 ? (
                  <p className="text-xs font-medium" style={{ color: 'var(--verdict-grounded)' }}>
                    No distorted or hallucinated claims recorded across evaluated models on this case.
                  </p>
                ) : (
                  <div className="space-y-2 pt-1">
                    {flaggedItems.map(({ run, c }) => {
                      const v = getEffectiveVerdict(c);
                      return (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-lg border text-xs"
                          style={{
                            backgroundColor: `var(--verdict-${v}-bg)`,
                            borderColor: `var(--verdict-${v}-border)`,
                          }}
                        >
                          <div className="font-semibold mb-0.5" style={{ color: `var(--verdict-${v})` }}>
                            {run.modelName} · {VERDICT_META[v].label} ({FAILURE_MODE_META[c.failureMode].label})
                          </div>
                          <div className="italic">“{c.text}”</div>
                          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            {c.rationale}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </article>
    </div>
  );
};
