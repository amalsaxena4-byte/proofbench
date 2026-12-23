import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ActiveTab,
  ApiKeyConfig,
  BenchmarkCase,
  BenchmarkPackId,
  ModelProfile,
  ModelRun,
  SourceDocument,
  Verdict,
} from '../types/proofbench';
import { BENCHMARK_CASES, DEFAULT_MODEL_PROFILES } from '../data/benchmarkCases';
import { SOURCE_DOCUMENTS } from '../data/sourceDocs';
import { ILLUSTRATIVE_DEMO_RUNS } from '../data/demoRuns';
import { computeScoreBreakdown } from '../engine/scoring';

interface SelectedClaimRef {
  runId: string;
  claimId: string;
}

interface ProofBenchState {
  activeTab: ActiveTab;
  theme: 'light' | 'dark';
  selectedPack: BenchmarkPackId | 'all';
  selectedCaseId: string;
  visibleModelIds: string[];
  selectedClaimRef: SelectedClaimRef | null;

  docs: SourceDocument[];
  cases: BenchmarkCase[];
  modelProfiles: ModelProfile[];
  runs: ModelRun[];
  apiKeys: ApiKeyConfig;

  setActiveTab: (tab: ActiveTab) => void;
  toggleTheme: () => void;
  setSelectedPack: (pack: BenchmarkPackId | 'all') => void;
  setSelectedCaseId: (caseId: string) => void;
  toggleVisibleModel: (modelId: string) => void;
  setSelectedClaimRef: (ref: SelectedClaimRef | null) => void;

  overrideClaimVerdict: (runId: string, claimId: string, override: Verdict | undefined) => void;
  upsertRun: (run: ModelRun) => void;
  addCustomDocument: (doc: SourceDocument) => void;
  addCustomCase: (bCase: BenchmarkCase) => void;
  setApiKeys: (partial: Partial<ApiKeyConfig>) => void;
  resetToBaselines: () => void;
}

export const useProofBench = create<ProofBenchState>()(
  persist(
    (set, get) => ({
      activeTab: 'arena',
      theme: 'light',
      selectedPack: 'all',
      selectedCaseId: BENCHMARK_CASES[0].id,
      visibleModelIds: DEFAULT_MODEL_PROFILES.map((m) => m.id),
      selectedClaimRef: null,

      docs: SOURCE_DOCUMENTS,
      cases: BENCHMARK_CASES,
      modelProfiles: DEFAULT_MODEL_PROFILES,
      runs: ILLUSTRATIVE_DEMO_RUNS,
      apiKeys: {
        gemini: '',
        openai: '',
        anthropic: '',
        customBaseUrl: '',
        customApiKey: '',
        customModel: '',
      },

      setActiveTab: (activeTab) => set({ activeTab }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      setSelectedPack: (selectedPack) => {
        const { cases } = get();
        const matching =
          selectedPack === 'all' ? cases : cases.filter((c) => c.pack === selectedPack);
        set({
          selectedPack,
          selectedCaseId: matching[0]?.id ?? get().selectedCaseId,
          selectedClaimRef: null,
        });
      },
      setSelectedCaseId: (selectedCaseId) => set({ selectedCaseId, selectedClaimRef: null }),
      toggleVisibleModel: (modelId) =>
        set((s) => {
          const exists = s.visibleModelIds.includes(modelId);
          if (exists && s.visibleModelIds.length === 1) return s;
          return {
            visibleModelIds: exists
              ? s.visibleModelIds.filter((id) => id !== modelId)
              : [...s.visibleModelIds, modelId],
          };
        }),
      setSelectedClaimRef: (selectedClaimRef) => set({ selectedClaimRef }),

      overrideClaimVerdict: (runId, claimId, override) =>
        set((s) => ({
          runs: s.runs.map((run) => {
            if (run.id !== runId) return run;
            const bCase = s.cases.find((c) => c.id === run.caseId);
            if (!bCase) return run;
            const nextClaims = run.claims.map((c) =>
              c.id === claimId ? { ...c, humanOverride: override } : c
            );
            return {
              ...run,
              claims: nextClaims,
              score: computeScoreBreakdown(nextClaims, bCase, run.rawResponse),
            };
          }),
        })),

      upsertRun: (newRun) =>
        set((s) => {
          const filtered = s.runs.filter(
            (r) => !(r.caseId === newRun.caseId && r.modelId === newRun.modelId)
          );
          const visible = s.visibleModelIds.includes(newRun.modelId)
            ? s.visibleModelIds
            : [...s.visibleModelIds, newRun.modelId];
          const hasProfile = s.modelProfiles.some((p) => p.id === newRun.modelId);
          return {
            runs: [newRun, ...filtered],
            visibleModelIds: visible,
            modelProfiles: hasProfile
              ? s.modelProfiles
              : [
                  ...s.modelProfiles,
                  {
                    id: newRun.modelId,
                    name: newRun.modelName,
                    badge: newRun.modelBadge,
                    color: newRun.providerColor,
                    description: 'User-added model evaluation profile.',
                  },
                ],
          };
        }),

      addCustomDocument: (doc) => set((s) => ({ docs: [doc, ...s.docs] })),
      addCustomCase: (bCase) =>
        set((s) => ({
          cases: [bCase, ...s.cases],
          selectedCaseId: bCase.id,
        })),
      setApiKeys: (partial) => set((s) => ({ apiKeys: { ...s.apiKeys, ...partial } })),

      resetToBaselines: () =>
        set({
          docs: SOURCE_DOCUMENTS,
          cases: BENCHMARK_CASES,
          modelProfiles: DEFAULT_MODEL_PROFILES,
          runs: ILLUSTRATIVE_DEMO_RUNS,
          selectedPack: 'all',
          selectedCaseId: BENCHMARK_CASES[0].id,
          visibleModelIds: DEFAULT_MODEL_PROFILES.map((m) => m.id),
          selectedClaimRef: null,
        }),
    }),
    {
      name: 'proofbench-store-v3',
      partialize: (state) => ({
        theme: state.theme,
        docs: state.docs,
        cases: state.cases,
        modelProfiles: state.modelProfiles,
        runs: state.runs,
        apiKeys: state.apiKeys,
      }),
    }
  )
);
