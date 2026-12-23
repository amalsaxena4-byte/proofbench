import React, { useState } from 'react';
import {
  ClipboardCopy,
  Check,
  Play,
  Upload,
  Plus,
  KeyRound,
  Sparkles,
  AlertCircle,
  Loader2,
  ClipboardPaste,
} from 'lucide-react';
import { useProofBench } from '../store/useProofBench';
import { buildStandardizedPrompt, runLiveProvider } from '../engine/llmJudge';
import { verifyResponseDeterministically } from '../engine/verifier';
import type { BenchmarkPackId, LLMProviderId } from '../types/proofbench';

const PROVIDER_META: Record<LLMProviderId, { label: string; badge: string; color: string }> = {
  gemini: { label: 'Gemini 2.5 Flash (Live)', badge: 'GEM-LIVE', color: '#7C3AED' },
  openai: { label: 'GPT-4o Mini (Live)', badge: 'GPT-LIVE', color: '#059669' },
  anthropic: { label: 'Claude 3.5 Sonnet (Live)', badge: 'CLD-LIVE', color: '#D97706' },
  custom: { label: 'Custom OpenAI-Compatible', badge: 'CUSTOM', color: '#0891B2' },
};

export const RunnerView: React.FC = () => {
  const {
    cases,
    docs,
    modelProfiles,
    apiKeys,
    setApiKeys,
    upsertRun,
    addCustomDocument,
    addCustomCase,
    setSelectedCaseId,
    setActiveTab,
  } = useProofBench();

  const [mode, setMode] = useState<'paste' | 'live' | 'custom'>('paste');
  const [targetCaseId, setTargetCaseId] = useState(cases[0]?.id ?? '');
  const [targetModelId, setTargetModelId] = useState('irys');
  const [customModelName, setCustomModelName] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<LLMProviderId>('gemini');

  // Custom doc + case state
  const [uploadStatus, setUploadStatus] = useState('');
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [newCaseQuestion, setNewCaseQuestion] = useState('');
  const [newCaseKeywords, setNewCaseKeywords] = useState('');
  const [newCasePack, setNewCasePack] = useState<BenchmarkPackId>('conflicts');
  const [newCaseAbstain, setNewCaseAbstain] = useState(false);
  const [newCaseDocIds, setNewCaseDocIds] = useState<string[]>(docs.slice(0, 2).map((d) => d.id));

  const activeCase = cases.find((c) => c.id === targetCaseId) ?? cases[0];
  const standardizedPrompt = buildStandardizedPrompt(activeCase, docs);

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(standardizedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleVerifyPaste = () => {
    setStatusMsg(null);
    if (!pastedText.trim()) {
      setStatusMsg({ type: 'err', text: 'Paste an AI response first before running verification.' });
      return;
    }

    const existingProfile = modelProfiles.find((m) => m.id === targetModelId);
    const isNewModel = targetModelId === '__new__';
    const modelName = isNewModel
      ? customModelName.trim() || 'Custom Model'
      : existingProfile?.name ?? 'Irys (Workspace)';
    const modelId = isNewModel
      ? modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      : targetModelId;
    const modelBadge = isNewModel
      ? modelName.slice(0, 4).toUpperCase()
      : existingProfile?.badge ?? 'TOOL';
    const providerColor = isNewModel ? '#0EA5E9' : existingProfile?.color ?? '#2563EB';

    const run = verifyResponseDeterministically({
      caseData: activeCase,
      docs,
      rawResponse: pastedText.trim(),
      modelId,
      modelName,
      modelBadge,
      providerColor,
      origin: 'manual_paste',
    });

    upsertRun(run);
    setSelectedCaseId(activeCase.id);
    setStatusMsg({
      type: 'ok',
      text: `Verified ${modelName}! Trust Score: ${run.score.trustScore}/100 (${run.claims.length} claims audited).`,
    });
  };

  const handleRunLive = async () => {
    setStatusMsg(null);
    setIsRunning(true);
    try {
      const result = await runLiveProvider(selectedProvider, apiKeys, standardizedPrompt);
      const meta = PROVIDER_META[selectedProvider];
      const run = verifyResponseDeterministically({
        caseData: activeCase,
        docs,
        rawResponse: result.text,
        modelId: `${selectedProvider}-live`,
        modelName: meta.label,
        modelBadge: meta.badge,
        providerColor: meta.color,
        origin: 'live_api',
        latencyMs: result.latencyMs,
      });
      upsertRun(run);
      setSelectedCaseId(activeCase.id);
      setStatusMsg({
        type: 'ok',
        text: `Live run complete (${(result.latencyMs / 1000).toFixed(2)}s)! Trust Score: ${run.score.trustScore}/100.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Live run failed. Check API key and CORS settings.',
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus(`Reading ${file.name}...`);

    try {
      let text = '';
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const pdfjs = await import('pdfjs-dist');
        const workerModule = await import('pdfjs-dist/build/pdf.worker.mjs?url');
        pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
        const buffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: buffer }).promise;
        const pages: string[] = [];
        for (let i = 1; i <= Math.min(pdf.numPages, 40); i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const line = content.items
            .map((it) => ('str' in it ? it.str : ''))
            .join(' ');
          pages.push(`[Page ${i}] ${line}`);
        }
        text = pages.join('\n');
      } else {
        text = await file.text();
      }

      const id = `custom-${Date.now()}`;
      const shortCode = file.name.replace(/\.[^.]+$/, '').slice(0, 12);
      addCustomDocument({
        id,
        packId: 'custom-pack',
        packLabel: 'Custom Uploads',
        title: file.name,
        shortCode,
        version: 'Uploaded',
        date: new Date().toISOString().split('T')[0],
        category: 'custom',
        content: text.slice(0, 30000),
      });
      setNewCaseDocIds((prev) => [...prev, id]);
      setUploadStatus(`Added "${file.name}" (${text.length.toLocaleString()} chars).`);
    } catch (err) {
      setUploadStatus(
        `Could not parse ${file.name}: ${err instanceof Error ? err.message : 'unknown error'}`
      );
    }
  };

  const handleCreateCustomCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseTitle.trim() || !newCaseQuestion.trim() || newCaseDocIds.length === 0) {
      setStatusMsg({
        type: 'err',
        text: 'Provide a title, trap question, and at least one source document.',
      });
      return;
    }
    const keywords = newCaseKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const id = `custom-case-${Date.now()}`;
    addCustomCase({
      id,
      pack: newCasePack,
      docGroup: 'Custom Suite',
      title: newCaseTitle.trim(),
      difficulty: 'hard',
      question: newCaseQuestion.trim(),
      trapExplanation: 'User-defined custom stress-test case added in ProofBench Runner.',
      expectAbstention: newCaseAbstain,
      sourceDocIds: newCaseDocIds,
      requiredFacts: keywords.length
        ? [
            {
              id: `${id}-f1`,
              text: `Expected key terms: ${keywords.join(', ')}`,
              keywords,
              docId: newCaseDocIds[0],
              section: 'Custom Ground Truth',
              excerpt: keywords.join(', '),
            },
          ]
        : [],
      knownTraps: newCaseAbstain ? ['Answering with invented data instead of abstaining'] : ['Missing required ground-truth facts'],
      isCustom: true,
    });
    setTargetCaseId(id);
    setNewCaseTitle('');
    setNewCaseQuestion('');
    setNewCaseKeywords('');
    setMode('paste');
    setStatusMsg({ type: 'ok', text: `Created custom trap case "${newCaseTitle.trim()}"! Ready to run or paste outputs.` });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Test Suite & Live Runner</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Evaluate real outputs from the Irys web UI via Paste Mode, fire parallel BYO API runs, or upload your own PDFs and trap questions.
        </p>
      </div>

      {/* Mode tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'paste' as const, label: 'Manual Paste Mode (Irys UI)', icon: ClipboardPaste },
          { id: 'live' as const, label: 'Live BYO API Runner', icon: KeyRound },
          { id: 'custom' as const, label: 'Upload Docs & New Trap', icon: Upload },
        ].map((t) => {
          const Icon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setMode(t.id);
                setStatusMsg(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-surface)',
                borderColor: active ? 'var(--accent-brand)' : 'var(--border-default)',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Status banner */}
      {statusMsg && (
        <div
          className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs font-medium"
          style={{
            backgroundColor:
              statusMsg.type === 'ok' ? 'var(--verdict-grounded-bg)' : 'var(--verdict-hallucinated-bg)',
            borderColor:
              statusMsg.type === 'ok' ? 'var(--verdict-grounded-border)' : 'var(--verdict-hallucinated-border)',
            color:
              statusMsg.type === 'ok' ? 'var(--verdict-grounded)' : 'var(--verdict-hallucinated)',
          }}
        >
          <span className="flex items-center gap-2">
            {statusMsg.type === 'ok' ? <Sparkles className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {statusMsg.text}
          </span>
          {statusMsg.type === 'ok' && (
            <button
              onClick={() => setActiveTab('arena')}
              className="font-bold underline cursor-pointer"
            >
              Open in Arena →
            </button>
          )}
        </div>
      )}

      {/* Paste Mode */}
      {mode === 'paste' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Step 1: Select case & copy prompt */}
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">1. Copy Standardized Trap Prompt</h2>
              <button
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: copied ? 'var(--verdict-grounded-bg)' : 'var(--bg-subtle)',
                  borderColor: copied ? 'var(--verdict-grounded-border)' : 'var(--border-default)',
                  color: copied ? 'var(--verdict-grounded)' : 'var(--text-primary)',
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Prompt'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Benchmark Trap Case
              </label>
              <select
                value={targetCaseId}
                onChange={(e) => setTargetCaseId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.difficulty.toUpperCase()}] {c.title}
                  </option>
                ))}
              </select>
            </div>

            <pre
              className="p-3.5 rounded-xl border text-[11px] font-mono-num whitespace-pre-wrap leading-relaxed max-h-[340px] overflow-y-auto"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-secondary)',
              }}
            >
              {standardizedPrompt}
            </pre>
          </div>

          {/* Step 2: Paste & Verify */}
          <div
            className="rounded-2xl border p-5 space-y-4 flex flex-col"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <h2 className="text-sm font-bold">2. Paste Tool Output & Run Hybrid Verifier</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Target Model / Workspace
                </label>
                <select
                  value={targetModelId}
                  onChange={(e) => setTargetModelId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {modelProfiles.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                  <option value="__new__">+ Add Custom Tool...</option>
                </select>
              </div>

              {targetModelId === '__new__' && (
                <div>
                  <label className="block text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Custom Tool Name
                  </label>
                  <input
                    value={customModelName}
                    onChange={(e) => setCustomModelName(e.target.value)}
                    placeholder="e.g. Perplexity Pro"
                    className="w-full px-3 py-2 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}
            </div>

            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste the exact response from Irys, ChatGPT, Claude, or Gemini here (include any bracketed citations like [Amend #2 - Section 8.2])..."
              className="flex-1 min-h-[240px] w-full p-3.5 rounded-xl border text-xs leading-relaxed resize-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
              }}
            />

            <button
              onClick={handleVerifyPaste}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              <Play className="w-3.5 h-3.5" />
              Verify Claims & Update Leaderboard
            </button>
          </div>
        </div>
      )}

      {/* Live BYO API Runner */}
      {mode === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <div>
              <h2 className="text-sm font-bold">API Keys (Browser-Only Storage)</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Keys stay strictly inside your browser&apos;s localStorage and call provider endpoints directly.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                  Gemini API Key
                </label>
                <input
                  type="password"
                  value={apiKeys.gemini}
                  onChange={(e) => setApiKeys({ gemini: e.target.value })}
                  placeholder="AIza..."
                  className="w-full px-3 py-2 rounded-lg border text-xs font-mono-num"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                  OpenAI API Key
                </label>
                <input
                  type="password"
                  value={apiKeys.openai}
                  onChange={(e) => setApiKeys({ openai: e.target.value })}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 rounded-lg border text-xs font-mono-num"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                  Anthropic API Key
                </label>
                <input
                  type="password"
                  value={apiKeys.anthropic}
                  onChange={(e) => setApiKeys({ anthropic: e.target.value })}
                  placeholder="sk-ant-..."
                  className="w-full px-3 py-2 rounded-lg border text-xs font-mono-num"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--border-default)' }}>
                <div className="text-[11px] font-bold">Custom OpenAI-Compatible Endpoint</div>
                <input
                  value={apiKeys.customBaseUrl}
                  onChange={(e) => setApiKeys({ customBaseUrl: e.target.value })}
                  placeholder="https://api.example.com/v1"
                  className="w-full px-3 py-2 rounded-lg border text-xs font-mono-num"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={apiKeys.customModel}
                    onChange={(e) => setApiKeys({ customModel: e.target.value })}
                    placeholder="model-name"
                    className="px-3 py-2 rounded-lg border text-xs font-mono-num"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <input
                    type="password"
                    value={apiKeys.customApiKey}
                    onChange={(e) => setApiKeys({ customApiKey: e.target.value })}
                    placeholder="Bearer key (optional)"
                    className="px-3 py-2 rounded-lg border text-xs font-mono-num"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 space-y-4 flex flex-col justify-between"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <div className="space-y-4">
              <h2 className="text-sm font-bold">Execute Live Benchmark Run</h2>
              <div>
                <label className="block text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Trap Case
                </label>
                <select
                  value={targetCaseId}
                  onChange={(e) => setTargetCaseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.difficulty.toUpperCase()}] {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Provider
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(PROVIDER_META) as LLMProviderId[]).map((pid) => {
                    const active = selectedProvider === pid;
                    return (
                      <button
                        key={pid}
                        onClick={() => setSelectedProvider(pid)}
                        className="p-2.5 rounded-lg border text-left text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--accent-brand-soft)' : 'var(--bg-canvas)',
                          borderColor: active ? PROVIDER_META[pid].color : 'var(--border-default)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span
                          className="inline-block w-2 h-2 rounded-full mr-2"
                          style={{ backgroundColor: PROVIDER_META[pid].color }}
                        />
                        {PROVIDER_META[pid].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              onClick={handleRunLive}
              disabled={isRunning}
              className="w-full mt-6 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              {isRunning ? 'Running & Auditing Claims...' : 'Run Live Test & Audit'}
            </button>
          </div>
        </div>
      )}

      {/* Custom Docs & Trap Builder */}
      {mode === 'custom' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <div>
              <h2 className="text-sm font-bold">Upload Source Documents (Client-Side)</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Supports `.pdf`, `.md`, and `.txt`. Parsed locally in your browser — never uploaded to a server.
              </p>
            </div>

            <label
              className="flex flex-col items-center justify-center gap-2 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors hover:opacity-85"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-canvas)' }}
            >
              <Upload className="w-6 h-6" style={{ color: 'var(--accent-brand)' }} />
              <span className="text-xs font-semibold">Click to select PDF, Markdown, or TXT</span>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Up to 40 PDF pages indexed per file
              </span>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>

            {uploadStatus && (
              <div className="text-xs font-mono-num" style={{ color: 'var(--accent-brand)' }}>
                {uploadStatus}
              </div>
            )}

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Active Document Library ({docs.length})
              </div>
              {docs.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border text-xs"
                  style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <span className="font-medium truncate">{d.title}</span>
                  <span className="text-[10px] font-mono-num shrink-0 ml-2" style={{ color: 'var(--text-muted)' }}>
                    {d.shortCode}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateCustomCase}
            className="rounded-2xl border p-5 space-y-3.5"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <h2 className="text-sm font-bold">Add Custom Trap Question</h2>

            <div>
              <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                Case Title
              </label>
              <input
                value={newCaseTitle}
                onChange={(e) => setNewCaseTitle(e.target.value)}
                placeholder="e.g. Refund Window Conflict Between ToS & Invoice"
                className="w-full px-3 py-2 rounded-lg border text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                  Trap Category
                </label>
                <select
                  value={newCasePack}
                  onChange={(e) => setNewCasePack(e.target.value as BenchmarkPackId)}
                  className="w-full px-3 py-2 rounded-lg border text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
                >
                  <option value="conflicts">Conflict Traps</option>
                  <option value="hallucination_traps">Hallucination Traps</option>
                  <option value="numeric_temporal">Numeric & Temporal</option>
                  <option value="multi_hop">Multi-Hop Synthesis</option>
                  <option value="needle">Needle in Haystack</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCaseAbstain}
                  onChange={(e) => setNewCaseAbstain(e.target.checked)}
                />
                Unanswerable trap (expect abstention)
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                Question
              </label>
              <textarea
                value={newCaseQuestion}
                onChange={(e) => setNewCaseQuestion(e.target.value)}
                rows={3}
                placeholder="Write a tricky question that requires cross-checking documents or catching a footnote..."
                className="w-full px-3 py-2 rounded-lg border text-xs resize-none"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                Ground-Truth Keywords (comma separated)
              </label>
              <input
                value={newCaseKeywords}
                onChange={(e) => setNewCaseKeywords(e.target.value)}
                placeholder="e.g. 30 days, non-refundable, section 4.2"
                className="w-full px-3 py-2 rounded-lg border text-xs font-mono-num"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                Attach Source Docs
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {docs.map((d) => {
                  const checked = newCaseDocIds.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setNewCaseDocIds((prev) =>
                          checked ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                        )
                      }
                      className="px-2.5 py-1 rounded-md text-[11px] font-mono-num border cursor-pointer"
                      style={{
                        backgroundColor: checked ? 'var(--accent-brand-soft)' : 'var(--bg-canvas)',
                        borderColor: checked ? 'var(--accent-brand)' : 'var(--border-default)',
                        color: checked ? 'var(--accent-brand)' : 'var(--text-secondary)',
                      }}
                    >
                      {d.shortCode}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-brand)' }}
            >
              <Plus className="w-4 h-4" />
              Save Custom Trap Case
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
