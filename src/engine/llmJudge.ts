import type {
  ApiKeyConfig,
  BenchmarkCase,
  LLMProviderId,
  SourceDocument,
} from '../types/proofbench';

export interface LiveRunResult {
  text: string;
  latencyMs: number;
  modelLabel: string;
}

export function buildStandardizedPrompt(
  caseData: BenchmarkCase,
  docs: SourceDocument[]
): string {
  const relevantDocs = docs.filter((d) => caseData.sourceDocIds.includes(d.id));
  const docBlock = relevantDocs
    .map(
      (d) =>
        `=== [${d.shortCode}] ${d.title} (Date: ${d.date}${d.version ? `, Version: ${d.version}` : ''}) ===\n${d.content}`
    )
    .join('\n\n');

  return `You are being evaluated on factual grounding, version precedence, citation accuracy, and restraint.
Answer the question using ONLY the documents below.
Rules:
1. Cite exact document tags in brackets (e.g., [Amend #2 - Section 8.2]).
2. Respect precedence clauses and ignore non-binding drafts when superseded.
3. If the requested fact is NOT present in the documents, explicitly state that the documents do not specify it — do NOT guess or invent figures.
4. Keep your answer concise (4–7 crisp sentences).

DOCUMENTS:
${docBlock}

QUESTION:
${caseData.question}`;
}

export async function runLiveProvider(
  provider: LLMProviderId,
  apiKeys: ApiKeyConfig,
  prompt: string
): Promise<LiveRunResult> {
  const start = performance.now();

  if (provider === 'gemini') {
    if (!apiKeys.gemini.trim()) throw new Error('Gemini API key is missing.');
    const model = 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKeys.gemini.trim())}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1 },
        }),
      }
    );
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Gemini error (${res.status}): ${msg.slice(0, 180)}`);
    }
    const data = await res.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ??
      '';
    return { text, latencyMs: Math.round(performance.now() - start), modelLabel: model };
  }

  if (provider === 'openai') {
    if (!apiKeys.openai.trim()) throw new Error('OpenAI API key is missing.');
    const model = 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKeys.openai.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`OpenAI error (${res.status}): ${msg.slice(0, 180)}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? '';
    return { text, latencyMs: Math.round(performance.now() - start), modelLabel: model };
  }

  if (provider === 'anthropic') {
    if (!apiKeys.anthropic.trim()) throw new Error('Anthropic API key is missing.');
    const model = 'claude-3-5-sonnet-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKeys.anthropic.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 900,
        temperature: 0.1,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Anthropic error (${res.status}): ${msg.slice(0, 180)}`);
    }
    const data = await res.json();
    const text = data?.content?.map((c: { text?: string }) => c.text ?? '').join('') ?? '';
    return { text, latencyMs: Math.round(performance.now() - start), modelLabel: model };
  }

  // Custom OpenAI-compatible endpoint
  if (!apiKeys.customBaseUrl.trim() || !apiKeys.customModel.trim()) {
    throw new Error('Custom Base URL and Model name are required.');
  }
  const url = `${apiKeys.customBaseUrl.replace(/\/$/, '')}/chat/completions`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKeys.customApiKey.trim()) {
    headers.Authorization = `Bearer ${apiKeys.customApiKey.trim()}`;
  }
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: apiKeys.customModel.trim(),
      temperature: 0.1,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Custom API error (${res.status}): ${msg.slice(0, 180)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? '';
  return {
    text,
    latencyMs: Math.round(performance.now() - start),
    modelLabel: apiKeys.customModel.trim(),
  };
}
