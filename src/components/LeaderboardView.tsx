import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Trophy, ShieldCheck, AlertOctagon, Activity } from 'lucide-react';
import { useProofBench } from '../store/useProofBench';
import { aggregateModelMetrics } from '../engine/scoring';
import { FAILURE_MODE_META, PACK_META, type FailureMode, type BenchmarkPackId } from '../types/proofbench';

const HEATMAP_FAILURE_MODES: FailureMode[] = [
  'wrong_version',
  'numeric_mismatch',
  'failed_abstention',
  'fabricated_fact',
  'context_twist',
  'silent_omission',
  'fake_citation',
];

export const LeaderboardView: React.FC = () => {
  const { runs, cases, theme } = useProofBench();
  const leaderboard = aggregateModelMetrics(runs, cases);

  const topModel = leaderboard[0];
  const lowestHallucination = [...leaderboard].sort(
    (a, b) => a.hallucinationRate - b.hallucinationRate
  )[0];
  const bestCitation = [...leaderboard].sort(
    (a, b) => b.avgCitationFidelity - a.avgCitationFidelity
  )[0];

  const radarData = [
    {
      axis: 'Grounding',
      ...Object.fromEntries(leaderboard.map((m) => [m.modelBadge, m.avgGrounding])),
    },
    {
      axis: 'Citations',
      ...Object.fromEntries(leaderboard.map((m) => [m.modelBadge, m.avgCitationFidelity])),
    },
    {
      axis: 'Restraint',
      ...Object.fromEntries(leaderboard.map((m) => [m.modelBadge, m.avgRestraint])),
    },
    {
      axis: 'Complete',
      ...Object.fromEntries(leaderboard.map((m) => [m.modelBadge, m.avgCompleteness])),
    },
    {
      axis: 'Conflicts',
      ...Object.fromEntries(leaderboard.map((m) => [m.modelBadge, m.conflictDetectionRate])),
    },
  ];

  const activePacks = Array.from(new Set(cases.map((c) => c.pack))) as BenchmarkPackId[];
  const packChartData = activePacks.map((packId) => ({
    pack: PACK_META[packId].label.replace(' Traps', '').replace(' in Haystack', ''),
    ...Object.fromEntries(leaderboard.map((m) => [m.modelBadge, m.packScores[packId] ?? 0])),
  }));

  const gridStroke = theme === 'dark' ? '#243044' : '#E2E8F0';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Leaderboard & Failure Analytics</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Aggregated across {cases.length} trap cases and {runs.length} audited runs. Updates live when you override a verdict or paste new outputs.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className="rounded-2xl border p-4 space-y-1"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Top Trust Score</span>
            <Trophy className="w-4 h-4" style={{ color: 'var(--verdict-grounded)' }} />
          </div>
          <div className="text-2xl font-mono-num font-bold">
            {topModel?.avgTrustScore ?? 0}
            <span className="text-sm font-normal" style={{ color: 'var(--text-muted)' }}>/100</span>
          </div>
          <div className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
            {topModel?.modelName ?? '—'}
          </div>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-1"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Lowest Hallucination</span>
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
          </div>
          <div className="text-2xl font-mono-num font-bold">
            {lowestHallucination?.hallucinationRate ?? 0}%
          </div>
          <div className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
            {lowestHallucination?.modelName ?? '—'}
          </div>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-1"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Best Citation Fidelity</span>
            <Activity className="w-4 h-4" style={{ color: 'var(--verdict-distorted)' }} />
          </div>
          <div className="text-2xl font-mono-num font-bold">
            {bestCitation?.avgCitationFidelity ?? 0}%
          </div>
          <div className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
            {bestCitation?.modelName ?? '—'}
          </div>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-1"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Total Critical Errors</span>
            <AlertOctagon className="w-4 h-4" style={{ color: 'var(--verdict-hallucinated)' }} />
          </div>
          <div className="text-2xl font-mono-num font-bold">
            {runs.reduce((acc, r) => acc + r.score.hallucinatedCount, 0)}
          </div>
          <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Across all evaluated claims
          </div>
        </div>
      </div>

      {/* Rankings Table */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
      >
        <div className="px-5 py-3.5 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <h2 className="text-sm font-bold">Overall Scorecard Ranking</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
              <tr>
                <th className="py-3 px-4 font-semibold">Rank</th>
                <th className="py-3 px-4 font-semibold">Model / Workspace</th>
                <th className="py-3 px-4 font-semibold text-right">Trust Score</th>
                <th className="py-3 px-4 font-semibold text-right">Grounding</th>
                <th className="py-3 px-4 font-semibold text-right">Citations</th>
                <th className="py-3 px-4 font-semibold text-right">Restraint</th>
                <th className="py-3 px-4 font-semibold text-right">Complete</th>
                <th className="py-3 px-4 font-semibold text-right">Halluc. Rate</th>
                <th className="py-3 px-4 font-semibold text-right">Avg Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-default)' }}>
              {leaderboard.map((m, i) => (
                <tr key={m.modelId} style={{ borderColor: 'var(--border-default)' }}>
                  <td className="py-3 px-4 font-mono-num font-bold">#{i + 1}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="font-semibold">{m.modelName}</span>
                      <span
                        className="text-[10px] font-mono-num px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
                      >
                        {m.runsCount} runs
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span
                      className="font-mono-num font-bold px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor:
                          m.avgTrustScore >= 85
                            ? 'var(--verdict-grounded-bg)'
                            : m.avgTrustScore >= 65
                              ? 'var(--verdict-distorted-bg)'
                              : 'var(--verdict-hallucinated-bg)',
                        color:
                          m.avgTrustScore >= 85
                            ? 'var(--verdict-grounded)'
                            : m.avgTrustScore >= 65
                              ? 'var(--verdict-distorted)'
                              : 'var(--verdict-hallucinated)',
                      }}
                    >
                      {m.avgTrustScore}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.avgGrounding}%</td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.avgCitationFidelity}%</td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.avgRestraint}%</td>
                  <td className="py-3 px-4 text-right font-mono-num">{m.avgCompleteness}%</td>
                  <td
                    className="py-3 px-4 text-right font-mono-num font-semibold"
                    style={{
                      color:
                        m.hallucinationRate === 0
                          ? 'var(--verdict-grounded)'
                          : m.hallucinationRate >= 25
                            ? 'var(--verdict-hallucinated)'
                            : 'var(--verdict-distorted)',
                    }}
                  >
                    {m.hallucinationRate}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num" style={{ color: 'var(--text-muted)' }}>
                    {m.avgLatencyMs > 0 ? `${(m.avgLatencyMs / 1000).toFixed(2)}s` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Radar */}
        <div
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          <h2 className="text-sm font-bold mb-1">Capability Radar (0–100%)</h2>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Balance across grounding, citations, abstention restraint, completeness, and conflict resolution.
          </p>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis dataKey="axis" tick={{ fill: tickColor, fontSize: 11 }} />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: tickColor, fontSize: 10 }}
                />
                {leaderboard.map((m) => (
                  <Radar
                    key={m.modelId}
                    name={m.modelBadge}
                    dataKey={m.modelBadge}
                    stroke={m.color}
                    fill={m.color}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                ))}
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF',
                    borderColor: gridStroke,
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Delta Bars */}
        <div
          className="rounded-2xl border p-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          <h2 className="text-sm font-bold mb-1">Score by Trap Category</h2>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Average Trust Score breakdown per benchmark category.
          </p>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={packChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="pack" tick={{ fill: tickColor, fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#111827' : '#FFFFFF',
                    borderColor: gridStroke,
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {leaderboard.map((m) => (
                  <Bar
                    key={m.modelId}
                    dataKey={m.modelBadge}
                    fill={m.color}
                    radius={[4, 4, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Failure Mode Heatmap */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
      >
        <div className="px-5 py-3.5 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <h2 className="text-sm font-bold">Failure-Mode Heatmap</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Count of detected errors per model × failure taxonomy. Darker red cells pinpoint exact failure blind spots.
          </p>
        </div>
        <div className="overflow-x-auto p-4">
          <table className="w-full text-xs border-separate border-spacing-1.5">
            <thead>
              <tr>
                <th className="text-left px-3 py-2 font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Failure Mode
                </th>
                {leaderboard.map((m) => (
                  <th key={m.modelId} className="text-center px-3 py-2 font-bold">
                    {m.modelBadge}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HEATMAP_FAILURE_MODES.map((fm) => (
                <tr key={fm}>
                  <td className="px-3 py-2 font-medium whitespace-nowrap">
                    {FAILURE_MODE_META[fm].label}
                  </td>
                  {leaderboard.map((m) => {
                    const count = m.totalFailureModes[fm] ?? 0;
                    const bg =
                      count === 0
                        ? 'var(--verdict-grounded-bg)'
                        : count === 1
                          ? 'var(--verdict-distorted-bg)'
                          : 'var(--verdict-hallucinated-bg)';
                    const fg =
                      count === 0
                        ? 'var(--verdict-grounded)'
                        : count === 1
                          ? 'var(--verdict-distorted)'
                          : 'var(--verdict-hallucinated)';
                    return (
                      <td
                        key={`${fm}-${m.modelId}`}
                        className="text-center py-2.5 px-3 rounded-lg font-mono-num font-bold"
                        style={{ backgroundColor: bg, color: fg }}
                      >
                        {count}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
