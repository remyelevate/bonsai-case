import type { RetrievedChunkContext } from "@/features/ai/types";

export type ScoredRetrievedChunk = RetrievedChunkContext & {
  score: number;
};

export function mergeRetrievedChunks(
  semantic: ScoredRetrievedChunk[],
  lexical: ScoredRetrievedChunk[],
  topK: number,
): RetrievedChunkContext[] {
  const combined = new Map<string, ScoredRetrievedChunk>();

  for (const chunk of semantic) {
    combined.set(chunk.chunkId, chunk);
  }

  for (const chunk of lexical) {
    const existing = combined.get(chunk.chunkId);

    if (!existing) {
      combined.set(chunk.chunkId, chunk);
      continue;
    }

    combined.set(chunk.chunkId, {
      ...existing,
      score: Math.max(existing.score, chunk.score),
    });
  }

  return [...combined.values()]
    .sort((left, right) => right.score - left.score)
    .slice(0, topK)
    .map(({ chunkId, pageNumber, content }) => ({
      chunkId,
      pageNumber,
      content,
    }));
}
