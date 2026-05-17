import type { RetrievedChunkContext } from "@/features/ai/types";
import type { ChecklistRetrievalQuery } from "@/features/rag/build-checklist-retrieval-query";
import {
  DEFAULT_RAG_MIN_SCORE,
  DEFAULT_RAG_TOP_K,
} from "@/features/rag/constants";
import { embedTexts } from "@/features/rag/embed-texts";
import { expandChunkContext } from "@/features/rag/expand-chunk-context";
import {
  mergeRetrievedChunks,
  type ScoredRetrievedChunk,
} from "@/features/rag/merge-retrieved-chunks";
import { retrieveChunksLexically } from "@/features/rag/retrieve-for-checklist-item";
import {
  rankChunksByQuery,
  type ChunkWithId,
} from "@/features/rag/retrieve-chunks";
import { analysisRepository } from "@/server/services/analysis-repository";

const LEXICAL_MIN_SCORE = 0.12;
const SEMANTIC_CANDIDATE_MULTIPLIER = 2;

export class ChunkRetrievalService {
  async retrieveForChecklistItem(
    query: string | ChecklistRetrievalQuery,
    analysisId: string,
    fallbackChunks: ChunkWithId[],
    options?: {
      topK?: number;
      minScore?: number;
    },
  ): Promise<RetrievedChunkContext[]> {
    const retrievalQuery = normalizeRetrievalQuery(query);
    const topK = options?.topK ?? DEFAULT_RAG_TOP_K;
    const minScore = options?.minScore ?? DEFAULT_RAG_MIN_SCORE;
    const candidateLimit = topK * SEMANTIC_CANDIDATE_MULTIPLIER;

    const lexicalScored = rankChunksByQuery(
      retrievalQuery.lexicalQuery,
      fallbackChunks,
      candidateLimit,
      { boostPhrases: retrievalQuery.boostPhrases },
    )
      .filter((chunk) => chunk.chunkId && chunk.score >= LEXICAL_MIN_SCORE)
      .map(
        (chunk): ScoredRetrievedChunk => ({
          chunkId: chunk.chunkId!,
          pageNumber: chunk.pageNumber,
          content: chunk.content,
          score: chunk.score,
        }),
      );

    const embeddedCount =
      await analysisRepository.countEmbeddedChunksForAnalysis(analysisId);

    let merged: RetrievedChunkContext[];

    if (embeddedCount > 0) {
      const semanticScored = await this.retrieveSemantically(
        retrievalQuery.embeddingQuery,
        analysisId,
        candidateLimit,
        minScore,
      );

      merged = mergeRetrievedChunks(semanticScored, lexicalScored, topK);
    } else {
      merged = lexicalScored
        .filter((chunk) => chunk.score >= minScore)
        .slice(0, topK)
        .map(({ chunkId, pageNumber, content }) => ({
          chunkId,
          pageNumber,
          content,
        }));
    }

    if (merged.length === 0 && lexicalScored.length > 0) {
      merged = lexicalScored.slice(0, topK).map(({ chunkId, pageNumber, content }) => ({
        chunkId,
        pageNumber,
        content,
      }));
    }

    return expandChunkContext(merged, fallbackChunks, topK + 4);
  }

  private async retrieveSemantically(
    query: string,
    analysisId: string,
    topK: number,
    minScore: number,
  ): Promise<ScoredRetrievedChunk[]> {
    const [queryEmbedding] = await embedTexts([query], "query");

    if (!queryEmbedding) {
      return [];
    }

    const rows = await analysisRepository.searchSimilarChunks(
      analysisId,
      queryEmbedding,
      topK,
    );

    return rows
      .filter((row) => row.score >= minScore)
      .map((row) => ({
        chunkId: row.id,
        pageNumber: row.page_number,
        content: row.content,
        score: row.score,
      }));
  }
}

export const chunkRetrievalService = new ChunkRetrievalService();

function normalizeRetrievalQuery(
  query: string | ChecklistRetrievalQuery,
): ChecklistRetrievalQuery {
  if (typeof query === "string") {
    return {
      embeddingQuery: query,
      lexicalQuery: query,
      boostPhrases: [],
    };
  }

  return query;
}
