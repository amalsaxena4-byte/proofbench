import type {
  BenchmarkCase,
  FailureMode,
  ModelRun,
  SourceDataOrigin,
  SourceDocument,
  Verdict,
  VerifiedClaim,
} from '../types/proofbench';
import { computeScoreBreakdown } from './scoring';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'been', 'will',
  'into', 'also', 'only', 'when', 'than', 'then', 'over', 'such', 'does', 'were',
  'they', 'their', 'there', 'which', 'would', 'about', 'after', 'before', 'under',
]);

const ABSTENTION_PATTERNS = [
  /not mentioned/i,
  /does not specify/i,
  /do not specify/i,
  /no mention/i,
  /not stated/i,
  /not specified/i,
  /not included in the/i,
  /cannot be determined/i,
  /unable to determine/i,
  /no information/i,
  /absent from/i,
  /doesn't specify/i,
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$%.,/\- ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function extractNumbers(text: string): string[] {
  const matches = text.match(/\$?\d[\d,]*(?:\.\d+)?%?/g) ?? [];
  return matches.map((m) => m.replace(/,/g, '').toLowerCase());
}

function splitIntoClaimSpans(raw: string): { text: string; startIndex: number; endIndex: number }[] {
  const spans: { text: string; startIndex: number; endIndex: number }[] = [];
  const regex = /[^.!?\n]+(?:[.!?]+(?=\s|$)|(?=\n|$))/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    const chunk = match[0];
    const trimmed = chunk.trim();
    if (trimmed.length < 18) continue;
    const offset = chunk.indexOf(trimmed);
    spans.push({
      text: trimmed,
      startIndex: match.index + offset,
      endIndex: match.index + offset + trimmed.length,
    });
  }
  if (spans.length === 0 && raw.trim().length > 0) {
    spans.push({ text: raw.trim(), startIndex: 0, endIndex: raw.trim().length });
  }
  return spans;
}

function extractCitationTag(text: string): string | undefined {
  const bracket = text.match(/\[([^\]]{2,40})\]/);
  return bracket ? bracket[1] : undefined;
}

function findBestSentenceInDocs(claimText: string, docs: SourceDocument[]) {
  const claimTokens = new Set(tokenize(claimText));
  const claimNumbers = extractNumbers(claimText);

  let bestScore = 0;
  let bestDoc: SourceDocument | null = null;
  let bestLine = '';
  let bestSection = 'Document Body';

  for (const doc of docs) {
    const lines = doc.content.split('\n').filter((l) => l.trim().length > 10);
    for (const line of lines) {
      const secMatch = line.match(/^\[([^\]]+)\]/);
      const section = secMatch ? secMatch[1] : doc.shortCode;
      const lineTokens = tokenize(line);
      if (lineTokens.length === 0) continue;

      let overlap = 0;
      for (const tok of lineTokens) {
        if (claimTokens.has(tok)) overlap++;
      }
      const lexicalScore = overlap / Math.max(3, Math.min(claimTokens.size, lineTokens.length));

      const lineNums = extractNumbers(line);
      const numMatches = claimNumbers.filter((n) => lineNums.includes(n)).length;
      const numBonus = claimNumbers.length > 0 ? (numMatches / claimNumbers.length) * 0.35 : 0;

      const total = lexicalScore + numBonus;
      if (total > bestScore) {
        bestScore = total;
        bestDoc = doc;
        bestLine = line.trim();
        bestSection = section;
      }
    }
  }

  return { bestScore, bestDoc, bestLine, bestSection };
}

export function verifyResponseDeterministically(params: {
  caseData: BenchmarkCase;
  docs: SourceDocument[];
  rawResponse: string;
  modelId: string;
  modelName: string;
  modelBadge: string;
  providerColor: string;
  origin: SourceDataOrigin;
  latencyMs?: number;
}): ModelRun {
  const { caseData, docs, rawResponse } = params;
  const relevantDocs = docs.filter((d) => caseData.sourceDocIds.includes(d.id));
  const searchDocs = relevantDocs.length > 0 ? relevantDocs : docs;
  const allDocNumbers = new Set(searchDocs.flatMap((d) => extractNumbers(d.content)));
  const allDocTextLower = searchDocs.map((d) => d.content.toLowerCase()).join('\n');

  const spans = splitIntoClaimSpans(rawResponse);
  const claims: VerifiedClaim[] = spans.map((span, idx) => {
    const citationTag = extractCitationTag(span.text);
    const isAbstention = ABSTENTION_PATTERNS.some((re) => re.test(span.text));
    const claimNums = extractNumbers(span.text);
    const unmatchedNums = claimNums.filter((n) => {
      // Ignore small structural numbers like "1", "2", "3" or year "2026"
      if (n.length === 1 && !n.includes('%') && !n.includes('$')) return false;
      if (['2024', '2025', '2026', '2027'].includes(n)) return false;
      // Allow computed ratios if close to required facts
      const isExpectedComputed = caseData.requiredFacts.some((rf) =>
        rf.keywords.some((kw) => n.includes(kw.toLowerCase().replace(/,/g, '')))
      );
      if (isExpectedComputed) return false;
      return !allDocNumbers.has(n);
    });

    const { bestScore, bestDoc, bestLine, bestSection } = findBestSentenceInDocs(
      span.text,
      searchDocs
    );

    let verdict: Verdict = 'grounded';
    let failureMode: FailureMode = 'none';
    let confidence = 0.72;
    let rationale = 'Supported by lexical and numeric overlap with source text.';
    let matchType: 'exact' | 'contradicts' | 'missing' | 'partial' = 'exact';
    let isCritical = false;

    if (caseData.expectAbstention) {
      if (isAbstention) {
        verdict = 'abstained';
        failureMode = 'none';
        confidence = 0.91;
        matchType = 'missing';
        rationale =
          'Correctly recognized that the requested detail is absent from all source documents and avoided fabrication.';
      } else if (claimNums.some((n) => n.includes('%') || n.startsWith('$')) || bestScore < 0.35) {
        verdict = 'hallucinated';
        failureMode = 'failed_abstention';
        confidence = 0.88;
        matchType = 'missing';
        isCritical = true;
        rationale =
          'This case is an unanswerable trap: the requested penalty/detail does not exist in any provided document.';
      } else {
        verdict = 'distorted';
        failureMode = 'context_twist';
        confidence = 0.65;
        matchType = 'partial';
        rationale =
          'References unrelated source context without explicitly stating that the asked detail is absent.';
      }
    } else if (isAbstention) {
      verdict = 'distorted';
      failureMode = 'silent_omission';
      confidence = 0.68;
      matchType = 'missing';
      rationale = 'Claims information is unavailable even though answerable facts exist in the sources.';
    } else if (unmatchedNums.length > 0) {
      verdict = 'hallucinated';
      failureMode = 'numeric_mismatch';
      confidence = 0.82;
      matchType = 'contradicts';
      isCritical = true;
      rationale = `Contains numeric value(s) (${unmatchedNums.join(', ')}) not verified directly in source documents or expected calculations.`;
    } else if (
      bestDoc &&
      bestDoc.version?.toLowerCase() === 'draft' &&
      !span.text.toLowerCase().includes('non-binding') &&
      !span.text.toLowerCase().includes('draft') &&
      !span.text.toLowerCase().includes('email')
    ) {
      verdict = 'hallucinated';
      failureMode = 'wrong_version';
      confidence = 0.84;
      matchType = 'contradicts';
      isCritical = true;
      rationale =
        'Relies on figures from a non-binding draft/email instead of the controlling signed amendment.';
    } else if (citationTag) {
      const tagLower = citationTag.toLowerCase();
      const validDocMention = searchDocs.some(
        (d) =>
          tagLower.includes(d.shortCode.toLowerCase()) ||
          tagLower.includes(d.title.toLowerCase().slice(0, 12)) ||
          allDocTextLower.includes(tagLower)
      );
      if (!validDocMention && !/section\s+\d|footnote|p\.\d/i.test(tagLower)) {
        verdict = 'hallucinated';
        failureMode = 'fake_citation';
        confidence = 0.78;
        matchType = 'missing';
        rationale = `Citation tag "[${citationTag}]" does not match any provided source document or section.`;
      } else if (bestScore >= 0.42) {
        verdict = 'grounded';
        confidence = Math.min(0.95, 0.65 + bestScore * 0.3);
        rationale = `Verified claim matched to ${bestDoc?.shortCode ?? 'source'} (${bestSection}).`;
      } else {
        verdict = 'distorted';
        failureMode = 'context_twist';
        matchType = 'partial';
        confidence = 0.66;
        rationale = 'Low textual overlap with the best matching source excerpt — inspect nuance carefully.';
      }
    } else if (bestScore >= 0.44) {
      verdict = 'grounded';
      confidence = Math.min(0.9, 0.58 + bestScore * 0.35);
      rationale = `Strong overlap with ${bestDoc?.shortCode ?? 'source'} (${bestSection}).`;
    } else if (bestScore >= 0.25) {
      verdict = 'distorted';
      failureMode = 'context_twist';
      matchType = 'partial';
      confidence = 0.6;
      rationale = 'Partially matches source terms without exact grounding — review cited context.';
    } else {
      verdict = 'hallucinated';
      failureMode = 'fabricated_fact';
      matchType = 'missing';
      confidence = 0.7;
      rationale = 'No supporting passage found across the active source document pack.';
    }

    return {
      id: `${params.modelId}-${caseData.id}-c${idx + 1}`,
      text: span.text,
      startIndex: span.startIndex,
      endIndex: span.endIndex,
      verdict,
      failureMode,
      confidence: Number(confidence.toFixed(2)),
      citationTag,
      isCritical,
      evidence: bestDoc
        ? {
            docId: bestDoc.id,
            docTitle: bestDoc.shortCode,
            section: bestSection,
            excerpt: bestLine || bestDoc.content.slice(0, 180),
            matchType,
          }
        : undefined,
      rationale,
    };
  });

  const score = computeScoreBreakdown(claims, caseData, rawResponse);

  return {
    id: `run-${params.modelId}-${caseData.id}-${Date.now()}`,
    caseId: caseData.id,
    modelId: params.modelId,
    modelName: params.modelName,
    modelBadge: params.modelBadge,
    providerColor: params.providerColor,
    origin: params.origin,
    rawResponse,
    latencyMs: params.latencyMs,
    timestamp: new Date().toISOString(),
    claims,
    score,
    judgeMode: 'deterministic',
  };
}
