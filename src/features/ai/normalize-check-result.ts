import type { AiCheckResult } from "@/features/ai/schemas/checklist-item-result";
import type {
  NormalizedCheckResult,
  RetrievedChunkContext,
} from "@/features/ai/types";

export function normalizeCheckResult(
  raw: AiCheckResult,
  allowedChunks: RetrievedChunkContext[],
): NormalizedCheckResult {
  const chunkById = new Map(
    allowedChunks.map((chunk) => [chunk.chunkId, chunk]),
  );

  const validatedEvidence = raw.evidence
    .map((entry) => resolveEvidenceEntry(entry, chunkById, allowedChunks))
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  let status = raw.status;
  let reasoning = raw.reasoning;
  let confidence = raw.confidence;

  if (validatedEvidence.length === 0) {
    status = "undetermined";
    confidence = Math.min(confidence, 0.4);

    if (raw.evidence.length > 0) {
      reasoning =
        "Geen verifieerbaar bewijs kon worden gekoppeld aan de opgehaalde documentfragmenten.";
    } else if (!reasoning.trim()) {
      reasoning = "Onvoldoende bewijs in het jaarrekeningdocument.";
    }
  }

  if (
    (status === "satisfied" || status === "not_satisfied") &&
    validatedEvidence.length === 0
  ) {
    status = "undetermined";
  }

  return {
    status,
    reasoning,
    confidence,
    evidence: validatedEvidence,
  };
}

export function undeterminedResult(reason: string): NormalizedCheckResult {
  return {
    status: "undetermined",
    reasoning: reason,
    confidence: 0,
    evidence: [],
  };
}

function resolveEvidenceEntry(
  entry: AiCheckResult["evidence"][number],
  chunkById: Map<string, RetrievedChunkContext>,
  allowedChunks: RetrievedChunkContext[],
) {
  const candidates: RetrievedChunkContext[] = [];
  const primary = chunkById.get(entry.chunkId);

  if (primary) {
    candidates.push(primary);
  }

  for (const chunk of allowedChunks) {
    if (!candidates.includes(chunk)) {
      candidates.push(chunk);
    }
  }

  for (const chunk of candidates) {
    const match = findQuoteOffsets(entry.quote, chunk.content);

    if (!match) {
      continue;
    }

    return {
      quote: match.matchedQuote,
      pageNumber: chunk.pageNumber,
      chunkId: chunk.chunkId,
      startOffset: match.startOffset,
      endOffset: match.endOffset,
    };
  }

  return null;
}

type QuoteMatch = {
  startOffset: number;
  endOffset: number;
  matchedQuote: string;
};

export function findQuoteOffsets(
  quote: string,
  content: string,
): QuoteMatch | null {
  const trimmed = stripEdgeEllipsis(quote.trim());

  if (!trimmed) {
    return null;
  }

  for (const candidate of uniqueStrings([quote, trimmed])) {
    const match = matchQuoteCandidate(candidate, content);
    if (match) {
      return match;
    }
  }

  const lines = splitQuoteLines(trimmed).sort((left, right) => right.length - left.length);

  for (const line of lines) {
    const match = matchQuoteCandidate(line, content);
    if (match) {
      return match;
    }
  }

  return null;
}

function matchQuoteCandidate(candidate: string, content: string): QuoteMatch | null {
  const exact = matchExact(candidate, content);
  if (exact) {
    return exact;
  }

  const flexible = matchFlexibleWhitespace(candidate, content);
  if (flexible) {
    return flexible;
  }

  if (normalizeQuoteText(candidate).length >= 8) {
    const dashFlexible = matchDashFlexible(candidate, content);
    if (dashFlexible) {
      return dashFlexible;
    }
  }

  return null;
}

function matchExact(candidate: string, content: string): QuoteMatch | null {
  const index = content.indexOf(candidate);

  if (index === -1) {
    return null;
  }

  return {
    startOffset: index,
    endOffset: index + candidate.length,
    matchedQuote: content.slice(index, index + candidate.length),
  };
}

function matchFlexibleWhitespace(
  quote: string,
  content: string,
): QuoteMatch | null {
  const tokens = tokenizeForMatch(quote);

  if (tokens.length === 0) {
    return null;
  }

  const pattern = tokens.map(escapeRegExp).join("\\s+");
  const regex = new RegExp(pattern, "u");
  const match = regex.exec(content);

  if (!match) {
    return null;
  }

  return {
    startOffset: match.index,
    endOffset: match.index + match[0].length,
    matchedQuote: match[0],
  };
}

function tokenizeForMatch(text: string): string[] {
  return stripEdgeEllipsis(text)
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

function splitQuoteLines(quote: string): string[] {
  return quote
    .split(/\n+/)
    .map((line) => stripEdgeEllipsis(line.trim()))
    .filter((line) => line.length >= 8);
}

function normalizeQuoteText(text: string): string {
  return text
    .replace(/[\u2013\u2014\u2212]/gu, "-")
    .replace(/\s+/gu, " ")
    .trim()
    .toLowerCase();
}

function matchDashFlexible(quote: string, content: string): QuoteMatch | null {
  const tokens = tokenizeForMatch(normalizeQuoteText(quote)).filter(
    (token) => !/^[\-–—\u2212]+$/u.test(token),
  );

  if (tokens.length === 0) {
    return null;
  }

  const pattern = `^[\\s\\-–—\\u2212]*${tokens
    .map(escapeRegExp)
    .join("[\\s\\-–—\\u2212]+")}`;
  const regex = new RegExp(pattern, "iu");
  const match = regex.exec(content);

  if (!match) {
    return null;
  }

  return {
    startOffset: match.index,
    endOffset: match.index + match[0].length,
    matchedQuote: match[0],
  };
}

function stripEdgeEllipsis(text: string): string {
  return text.replace(/^[\s.…]+/u, "").replace(/[\s.…]+$/u, "").trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}
