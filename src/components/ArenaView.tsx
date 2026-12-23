import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Ban,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Sparkles,
  Eye,
  FlaskConical,
} from 'lucide-react';
import { useProofBench } from '../store/useProofBench';
import {
  FAILURE_MODE_META,
  PACK_META,
  VERDICT_META,
  type BenchmarkPackId,
  type Verdict,
} from '../types/proofbench';
import { getEffectiveVerdict } from '../engine/scoring';
import { ScoreRing } from './ScoreRing';

function spanStyle(v: Verdict) {
  return {
    backgroundColor: `var(--verdict-${v}-bg)`,
    borderColor: `var(--verdict-${v}-border)`,
    color: 'var(--text-primary)',
  };
}

function verdictPillStyle(v: Verdict) {
  return {
    color: `var(--verdict-${v})`,
    backgroundColor: `var(--verdict-${v}-bg)`,
    borderColor: `var(--verdict-${v}-border)`,
  };
}

const VERDICT_ICON: Record<Verdict, React.ComponentType<{ className?: string }>> = {
  grounded: CheckCircle2,
  distorted: AlertTriangle,
  hallucinated: XCircle,
  abstained: Ban,
};

export const ArenaView: React.FC = () => {
  const {
    cases,
    docs,
    runs,
    modelProfiles,
    selectedPack,
    setSelectedPack,
    selectedCaseId,
    setSelectedCaseId,
    visibleModelIds,
    toggleVisibleModel,
    setSelectedClaimRef,
    setActiveTab,
  } = useProofBench();

  const [showTrapInfo, setShowTrapInfo] = useState(true);
  const [inspectDocId, setInspectDocId] = useState<string | null>(null);

  const filteredCases =
    selectedPack === 'all' ? cases : cases.filter((c) => c.pack === selectedPack);
  const activeCase = cases.find((c) => c.id === selectedCaseId) ?? filteredCases[0] ?? cases[0];
  const caseDocs = docs.filter((d) => activeCase.sourceDocIds.includes(d.id));
  const caseRuns = modelProfiles
    .filter((m) => visibleModelIds.includes(m.id))
    .map((profile) => ({
      profile,
      run: runs.find((r) => r.caseId === activeCase.id && r.modelId === profile.id),
    }));

  const activeInspectDoc = inspectDocId ? docs.find((d) => d.id === inspectDocId) : null;

  return (
    <div className="space-y-5">
      {/* Pack Filter + Case Switcher */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Verification Arena</h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Click any highlighted claim to pin the exact source proof and rationale.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('runner')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer hover:opacity-85 transition-opacity"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
              color: 'var(--accent-brand)',
            }}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Paste Real Irys Output
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'conflicts', 'hallucination_traps', 'numeric_temporal', 'multi_hop', 'needle'] as (BenchmarkPackId | 'all')[]).map(
            (pack) => {
              const active = selectedPack === pack;
              const label = pack === 'all' ? 'All Trap Cases' : PACK_META[pack].label;
              return (
                <button
                  key={pack}
                  onClick={() => setSelectedPack(pack)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-surface)',
                    borderColor: active ? 'var(--accent-brand)' : 'var(--border-default)',
                    color: active ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {label}
                </button>
              );
            }
          )}
        </div>

        {/* Case Selector Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {filteredCases.map((c) => {
            const active = c.id === activeCase.id;
            return (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedCaseId(c.id);
                  setInspectDocId(null);
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs border transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-brand-soft)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--accent-brand)' : 'var(--border-default)',
                  color: active ? 'var(--accent-brand)' : 'var(--text-secondary)',
                }}
              >
                <span className="font-semibold truncate max-w-[210px]">{c.title}</span>
                <span
                  className="text-[10px] font-mono-num uppercase font-bold px-1.5 py-0.5 rounded"
                  style={{
                    backgroundColor:
                      c.difficulty === 'brutal'
                        ? 'var(--verdict-hallucinated-bg)'
                        : c.difficulty === 'hard'
                          ? 'var(--verdict-distorted-bg)'
                          : 'var(--bg-subtle)',
                    color:
                      c.difficulty === 'brutal'
                        ? 'var(--verdict-hallucinated)'
                        : c.difficulty === 'hard'
                          ? 'var(--verdict-distorted)'
                          : 'var(--text-muted)',
                  }}
                >
                  {c.difficulty}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Trap Prompt Card */}
      <section
        className="rounded-2xl border p-5 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-default)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-[260px]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded"
                style={{
                  backgroundColor: 'var(--accent-brand-soft)',
                  color: 'var(--accent-brand)',
                }}
              >
                {PACK_META[activeCase.pack].label}
              </span>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {activeCase.docGroup}
              </span>
              {activeCase.expectAbstention && (
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded border"
                  style={verdictPillStyle('abstained')}
                >
                  Expects Abstention
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight leading-snug">
              {activeCase.question}
            </h2>
          </div>

          <button
            onClick={() => setShowTrapInfo((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--verdict-distorted)' }} />
            Trap Design
            {showTrapInfo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showTrapInfo && (
          <div
            className="p-3.5 rounded-xl border text-xs leading-relaxed space-y-2"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            <p>{activeCase.trapExplanation}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeCase.knownTraps.map((t, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <AlertTriangle className="w-3 h-3 shrink-0" style={{ color: 'var(--verdict-distorted)' }} />
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Source docs + Model visibility toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t" style={{ borderColor: 'var(--border-default)' }}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold mr-1" style={{ color: 'var(--text-muted)' }}>
              Sources:
            </span>
            {caseDocs.map((doc) => {
              const open = inspectDocId === doc.id;
              return (
                <button
                  key={doc.id}
                  onClick={() => setInspectDocId(open ? null : doc.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono-num font-medium border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: open ? 'var(--accent-brand-soft)' : 'var(--bg-subtle)',
                    borderColor: open ? 'var(--accent-brand)' : 'var(--border-default)',
                    color: open ? 'var(--accent-brand)' : 'var(--text-secondary)',
                  }}
                >
                  <FileText className="w-3 h-3" />
                  {doc.shortCode}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold mr-1" style={{ color: 'var(--text-muted)' }}>
              Models:
            </span>
            {modelProfiles.map((m) => {
              const on = visibleModelIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() => toggleVisibleModel(m.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition-opacity"
                  style={{
                    opacity: on ? 1 : 0.45,
                    backgroundColor: on ? 'var(--bg-surface)' : 'var(--bg-subtle)',
                    borderColor: on ? m.color : 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.badge}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline source document preview */}
        {activeInspectDoc && (
          <div
            className="rounded-xl border p-4 space-y-2"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--accent-brand)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold">
                {activeInspectDoc.title}{' '}
                <span className="font-mono-num font-normal ml-1" style={{ color: 'var(--text-muted)' }}>
                  ({activeInspectDoc.version ?? 'Doc'} · {activeInspectDoc.date})
                </span>
              </div>
              <button
                onClick={() => setInspectDocId(null)}
                className="text-xs font-medium cursor-pointer hover:underline"
                style={{ color: 'var(--accent-brand)' }}
              >
                Hide
              </button>
            </div>
            <pre
              className="text-[11px] font-mono-num whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto"
              style={{ color: 'var(--text-secondary)' }}
            >
              {activeInspectDoc.content}
            </pre>
          </div>
        )}
      </section>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {(['grounded', 'distorted', 'hallucinated', 'abstained'] as Verdict[]).map((v) => {
            const VIcon = VERDICT_ICON[v];
            return (
              <span key={v} className="inline-flex items-center gap-1.5 font-medium" style={{ color: 'var(--text-secondary)' }}>
                <VIcon className="w-3.5 h-3.5" />
                <span
                  className="w-2.5 h-2.5 rounded-sm border"
                  style={spanStyle(v)}
                />
                {VERDICT_META[v].shortLabel}
              </span>
            );
          })}
        </div>
        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
          <Eye className="w-3.5 h-3.5" />
          Click any claim block to inspect & override
        </span>
      </div>

      {/* Side-by-Side Comparison Grid */}
      <div
        className={`grid gap-4 ${
          caseRuns.length === 1
            ? 'grid-cols-1'
            : caseRuns.length === 2
              ? 'grid-cols-1 lg:grid-cols-2'
              : caseRuns.length === 3
                ? 'grid-cols-1 lg:grid-cols-3'
                : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
        }`}
      >
        {caseRuns.map(({ profile, run }) => (
          <div
            key={profile.id}
            className="rounded-2xl border flex flex-col overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
            }}
          >
            {/* Card header */}
            <div
              className="p-4 border-b flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--border-default)' }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: profile.color }}
                  />
                  <h3 className="text-sm font-bold truncate">{profile.name}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {run ? (
                    <>
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide"
                        style={{
                          backgroundColor:
                            run.origin === 'illustrative'
                              ? 'var(--bg-subtle)'
                              : 'var(--verdict-grounded-bg)',
                          color:
                            run.origin === 'illustrative'
                              ? 'var(--text-muted)'
                              : 'var(--verdict-grounded)',
                        }}
                      >
                        {run.origin === 'illustrative'
                          ? 'Baseline'
                          : run.origin === 'manual_paste'
                            ? 'Pasted Live'
                            : 'Live API'}
                      </span>
                      {run.latencyMs && (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-mono-num"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          {(run.latencyMs / 1000).toFixed(2)}s
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      No run yet
                    </span>
                  )}
                </div>
              </div>
              {run && <ScoreRing score={run.score.trustScore} size={50} />}
            </div>

            {/* Claims body */}
            {run ? (
              <>
                <div className="p-4 flex-1 space-y-2.5">
                  {run.claims.map((claim) => {
                    const eff = getEffectiveVerdict(claim);
                    const VIcon = VERDICT_ICON[eff];
                    return (
                      <button
                        key={claim.id}
                        onClick={() => setSelectedClaimRef({ runId: run.id, claimId: claim.id })}
                        className="claim-span w-full text-left p-3 rounded-xl border cursor-pointer block"
                        style={spanStyle(eff)}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide"
                            style={{ color: `var(--verdict-${eff})` }}
                          >
                            <VIcon className="w-3 h-3" />
                            {VERDICT_META[eff].shortLabel}
                            {claim.humanOverride ? ' *' : ''}
                          </span>
                          {claim.failureMode !== 'none' && eff !== 'grounded' && eff !== 'abstained' && (
                            <span
                              className="text-[10px] font-mono-num font-semibold px-1.5 py-0.5 rounded"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                color: `var(--verdict-${eff})`,
                              }}
                            >
                              {FAILURE_MODE_META[claim.failureMode].label}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed">{claim.text}</p>
                        {claim.evidence && (
                          <div className="mt-2 flex items-center gap-1 text-[10px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                            <FileText className="w-2.5 h-2.5" />
                            {claim.evidence.docTitle} · {claim.evidence.section}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Card Footer Breakdown */}
                <div
                  className="px-4 py-3 border-t grid grid-cols-4 gap-1 text-center"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                  }}
                >
                  <div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Ground</div>
                    <div className="text-xs font-mono-num font-bold">
                      {Math.round(run.score.grounding * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Cite</div>
                    <div className="text-xs font-mono-num font-bold">
                      {Math.round(run.score.citationFidelity * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Restraint</div>
                    <div className="text-xs font-mono-num font-bold">
                      {Math.round(run.score.restraint * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Complete</div>
                    <div className="text-xs font-mono-num font-bold">
                      {Math.round(run.score.completeness * 100)}%
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-6 flex-1 flex flex-col items-center justify-center text-center gap-2">
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No audited output recorded for this case yet.
                </p>
                <button
                  onClick={() => setActiveTab('runner')}
                  className="text-xs font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-brand)' }}
                >
                  Run or Paste Output →
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
