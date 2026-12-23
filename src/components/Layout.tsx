import React from 'react';
import {
  LayoutGrid,
  BarChart3,
  FlaskConical,
  FileText,
  Sun,
  Moon,
  ShieldCheck,
  RotateCcw,
  Download,
} from 'lucide-react';
import type { ActiveTab } from '../types/proofbench';
import { useProofBench } from '../store/useProofBench';
import { aggregateModelMetrics } from '../engine/scoring';

interface LayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'arena', label: 'Arena', icon: LayoutGrid },
  { id: 'leaderboard', label: 'Leaderboard', icon: BarChart3 },
  { id: 'runner', label: 'Runner', icon: FlaskConical },
  { id: 'report', label: 'Proof Report', icon: FileText },
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { activeTab, setActiveTab, theme, toggleTheme, runs, cases, resetToBaselines } =
    useProofBench();

  const leaderboard = aggregateModelMetrics(runs, cases);
  const topModel = leaderboard[0];
  const hasRealRuns = runs.some((r) => r.origin !== 'illustrative');

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Sidebar */}
      <aside
        className="no-print hidden md:flex md:flex-col w-60 shrink-0 border-r sticky top-0 h-screen"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-default)',
        }}
      >
        <div
          className="px-5 h-16 flex items-center gap-2.5 border-b"
          style={{ borderColor: 'var(--border-default)' }}
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-sm"
            style={{ backgroundColor: 'var(--accent-brand)' }}
          >
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight leading-none">ProofBench</div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Prove & Build Lab
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-brand-soft)' : 'transparent',
                  color: active ? 'var(--accent-brand)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div
          className="p-3 m-3 rounded-xl border space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-default)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Data Status
            </span>
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: hasRealRuns ? 'var(--verdict-grounded-bg)' : 'var(--verdict-distorted-bg)',
                color: hasRealRuns ? 'var(--verdict-grounded)' : 'var(--verdict-distorted)',
              }}
            >
              {hasRealRuns ? 'Live + Demo' : 'Illustrative'}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {hasRealRuns
              ? 'Includes your pasted or live API evaluation runs.'
              : 'Recorded baseline data. Paste real Irys UI outputs in Runner to replace.'}
          </p>
          <button
            onClick={() => {
              if (window.confirm('Reset all documents, cases, and runs back to baseline demo data?')) {
                resetToBaselines();
              }
            }}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] font-medium py-1.5 rounded-md border transition-colors cursor-pointer hover:opacity-80"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="w-3 h-3" />
            Reset Baselines
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header
          className="no-print sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b backdrop-blur-md"
          style={{
            backgroundColor: theme === 'dark' ? 'rgba(17,24,39,0.88)' : 'rgba(255,255,255,0.88)',
            borderColor: 'var(--border-default)',
          }}
        >
          {/* Mobile title + nav */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-md flex items-center justify-center text-white"
                style={{ backgroundColor: 'var(--accent-brand)' }}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm">ProofBench</span>
            </div>
            <div className="hidden sm:flex items-center gap-3 text-xs">
              <span className="font-mono-num font-semibold px-2.5 py-1 rounded-md border" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-subtle)' }}>
                {cases.length} Trap Cases
              </span>
              <span className="font-mono-num font-semibold px-2.5 py-1 rounded-md border" style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-subtle)' }}>
                {runs.length} Audited Runs
              </span>
              {topModel && (
                <span className="hidden lg:inline-flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                  Leader:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{topModel.modelName}</strong>
                  <span
                    className="font-mono-num font-bold"
                    style={{ color: 'var(--verdict-grounded)' }}
                  >
                    {topModel.avgTrustScore}/100
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              title="Toggle theme"
              className="p-2 rounded-lg border transition-colors cursor-pointer"
              style={{
                borderColor: 'var(--border-default)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setActiveTab('report')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Proof Report</span>
              <span className="sm:hidden">Export</span>
            </button>
          </div>
        </header>

        {/* Mobile bottom nav */}
        <nav
          className="no-print md:hidden flex border-b px-2 py-1.5 gap-1 overflow-x-auto"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-default)',
          }}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--accent-brand-soft)' : 'transparent',
                  color: active ? 'var(--accent-brand)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <main className="flex-1 p-4 sm:p-6 max-w-[1520px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
