import type { RetrievedChunkContext } from "@/features/ai/types";
import {
  DEFAULT_RAG_MIN_SCORE,
  DEFAULT_RAG_TOP_K,
} from "@/features/rag/constants";
import {
  rankChunksByQuery,
  type ChunkWithId,
} from "@/features/rag/retrieve-chunks";

export type { ChunkWithId };

export function retrieveChunksLexically(
  query: string,
  chunks: ChunkWithId[],
  options?: {
    topK?: number;
    minScore?: number;
  },
): RetrievedChunkContext[] {
  const topK = options?.topK ?? DEFAULT_RAG_TOP_K;
  const minScore = options?.minScore ?? DEFAULT_RAG_MIN_SCORE;

  const ranked = rankChunksByQuery(query, chunks, topK).filter(
    (chunk) => chunk.score >= minScore,
  );

  return ranked.flatMap((chunk) => {
    if (!chunk.chunkId) {
      return [];
    }

    return [
      {
        chunkId: chunk.chunkId,
        pageNumber: chunk.pageNumber,
        content: chunk.content,
      },
    ];
  });
}

/** @deprecated Use chunkRetrievalService.retrieveForChecklistItem for semantic search. */
export function retrieveChunksForChecklistItem(
  query: string,
  chunks: ChunkWithId[],
  options?: {
    topK?: number;
    minScore?: number;
  },
): RetrievedChunkContext[] {
  return retrieveChunksLexically(query, chunks, options);
}
