import type { RankedChunk } from "@/features/rag/types";

export type ChunkWithId = RankedChunk & {
  chunkId: string;
};

export type RankChunksOptions = {
  boostPhrases?: string[];
};

export function rankChunksByQuery(
  query: string,
  chunks: ChunkWithId[],
  topK: number = 5,
  options?: RankChunksOptions,
): RankedChunk[] {
  const tokens = tokenize(query);
  const boostPhrases = normalizeBoostPhrases(options?.boostPhrases ?? []);

  if (tokens.length === 0 && boostPhrases.length === 0) {
    return [];
  }

  const scored = chunks
    .map((chunk) => ({
      ...chunk,
      score: scoreChunk(tokens, tokenize(chunk.content), boostPhrases, chunk.content),
    }))
    .filter((chunk) => chunk.score > 0)
    .sort((left, right) => right.score - left.score);

  return scored.slice(0, topK);
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

export function scoreOverlap(queryTokens: string[], chunkTokens: string[]): number {
  if (queryTokens.length === 0 || chunkTokens.length === 0) {
    return 0;
  }

  const chunkSet = new Set(chunkTokens);
  let matches = 0;

  for (const token of queryTokens) {
    if (chunkSet.has(token)) {
      matches += 1;
    }
  }

  return matches / queryTokens.length;
}

function normalizeBoostPhrases(phrases: string[]): string[] {
  const normalized = new Set<string>();

  for (const phrase of phrases) {
    const trimmed = phrase.trim().toLowerCase();
    if (trimmed.length > 3) {
      normalized.add(trimmed);
    }
  }

  return [...normalized];
}

function scoreChunk(
  queryTokens: string[],
  chunkTokens: string[],
  boostPhrases: string[],
  chunkContent: string,
): number {
  const tokenScore =
    queryTokens.length > 0 ? scoreOverlap(queryTokens, chunkTokens) : 0;
  const phraseBonus = scorePhraseMatches(boostPhrases, chunkContent);

  if (tokenScore === 0 && phraseBonus === 0) {
    return 0;
  }

  return Math.min(1, tokenScore + phraseBonus);
}

function scorePhraseMatches(boostPhrases: string[], chunkContent: string): number {
  if (boostPhrases.length === 0) {
    return 0;
  }

  const contentLower = chunkContent.toLowerCase();
  let matches = 0;

  for (const phrase of boostPhrases) {
    if (contentLower.includes(phrase)) {
      matches += 1;
    }
  }

  return Math.min(0.5, matches * 0.2);
}
