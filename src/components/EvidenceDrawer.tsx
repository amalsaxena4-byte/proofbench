import React from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Ban,
  FileSearch,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useProofBench } from '../store/useProofBench';
import { FAILURE_MODE_META, VERDICT_META, type Verdict } from '../types/proofbench';
import { getEffectiveVerdict } from '../engine/scoring';

const VERDICT_ICON: Record<Verdict, React.ComponentType<{ className?: string }>> = {
  grounded: CheckCircle2,
  distorted: AlertTriangle,
  hallucinated: XCircle,
  abstained: Ban,
};

function verdictStyles(v: Verdict) {
  return {
    color: `var(--verdict-${v})`,
    backgroundColor: `var(--verdict-${v}-bg)`,
    borderColor: `var(--verdict-${v}-border)`,
  };
}

export const EvidenceDrawer: React.FC = () => {
  const { selectedClaimRef, setSelectedClaimRef, runs, docs, overrideClaimVerdict } =
    useProofBench();

  if (!selectedClaimRef) return null;

  const run = runs.find((r) => r.id === selectedClaimRef.runId);
  const claim = run?.claims.find((c) => c.id === selectedClaimRef.claimId);
  if (!run || !claim) return null;

  const effectiveVerdict = getEffectiveVerdict(claim);
  const Icon = VERDICT_ICON[effectiveVerdict];
  const fullDoc = claim.evidence ? docs.find((d) => d.id === claim.evidence?.docId) : undefined;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
        onClick={() => setSelectedClaimRef(null)}
      />

      {/* Drawer */}
      <aside
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg flex flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-default)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-default)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileSearch className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} />
              <h3 className="text-sm font-bold tracking-tight truncate">Forensic Claim Inspector</h3>
            </div>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              {run.modelName} · Confidence{' '}
              <span className="font-mono-num font-semibold">{Math.round(claim.confidence * 100)}%</span>
            </p>
          </div>
          <button
            onClick={() => setSelectedClaimRef(null)}
            className="p-1.5 rounded-lg border cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Verdict + Failure Mode badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border"
              style={verdictStyles(effectiveVerdict)}
            >
              <Icon className="w-3.5 h-3.5" />
              {VERDICT_META[effectiveVerdict].label}
              {claim.humanOverride && <span className="opacity-75">(Override)</span>}
            </span>

            {claim.failureMode !== 'none' && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <ShieldAlert className="w-3 h-3" />
                {FAILURE_MODE_META[claim.failureMode].label}
              </span>
            )}

            {claim.isCritical && (
              <span
                className="px-2 py-1 rounded-full text-[11px] font-mono-num font-bold border"
                style={verdictStyles('hallucinated')}
              >
                -10 Critical Penalty
              </span>
            )}
          </div>

          {/* Atomic Claim */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Atomic Claim Evaluated
            </div>
            <div
              className="p-3.5 rounded-xl border text-sm leading-relaxed"
              style={verdictStyles(effectiveVerdict)}
            >
              “{claim.text}”
            </div>
          </div>

          {/* Judge Rationale */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Auditor Rationale
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {claim.rationale}
            </p>
          </div>

          {/* Evidence Excerpt */}
          {claim.evidence && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Source Evidence Match
                </span>
                <span
                  className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {claim.evidence.docTitle} · {claim.evidence.section}
                </span>
              </div>

              <div
                className="p-3.5 rounded-xl border text-xs font-mono-num leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor:
                    claim.evidence.matchType === 'contradicts'
                      ? 'var(--verdict-hallucinated-border)'
                      : 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                {claim.evidence.excerpt}
              </div>

              {fullDoc && (
                <details className="mt-2.5">
                  <summary
                    className="text-xs font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--accent-brand)' }}
                  >
                    View full source document: {fullDoc.title}
                  </summary>
                  <pre
                    className="mt-2 p-3 rounded-lg border text-[11px] whitespace-pre-wrap leading-relaxed font-mono-num max-h-60 overflow-y-auto"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {fullDoc.content}
                  </pre>
                </details>
              )}
            </div>
          )}

          {/* Human Researcher Override */}
          <div
            className="p-4 rounded-xl border space-y-3"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-default)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold">Human Researcher Override</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Recalculates Trust Score & leaderboard immediately.
                </div>
              </div>
              {claim.humanOverride && (
                <button
                  onClick={() => overrideClaimVerdict(run.id, claim.id, undefined)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-brand)' }}
                >
                  <RotateCcw className="w-3 h-3" />
                  Revert
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['grounded', 'distorted', 'hallucinated', 'abstained'] as Verdict[]).map((v) => {
                const VIcon = VERDICT_ICON[v];
                const isSelected = effectiveVerdict === v;
                return (
                  <button
                    key={v}
                    onClick={() =>
                      overrideClaimVerdict(run.id, claim.id, v === claim.verdict ? undefined : v)
                    }
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer"
                    style={
                      isSelected
                        ? verdictStyles(v)
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-default)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <VIcon className="w-3.5 h-3.5" />
                    {VERDICT_META[v].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
