import { embedTexts } from "@/features/rag/embed-texts";
import { EMBEDDING_BATCH_SIZE } from "@/features/rag/constants";
import { analysisRepository } from "@/server/services/analysis-repository";

export class ChunkEmbeddingService {
  async embedAnalysisChunks(analysisId: string): Promise<number> {
    const chunks = await analysisRepository.getChunksForAnalysis(analysisId);

    if (chunks.length === 0) {
      return 0;
    }

    let embeddedCount = 0;

    for (let index = 0; index < chunks.length; index += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(index, index + EMBEDDING_BATCH_SIZE);
      const vectors = await embedTexts(batch.map((chunk) => chunk.content));

      await analysisRepository.updateChunkEmbeddings(
        batch.map((chunk, batchIndex) => ({
          id: chunk.id,
          embedding: vectors[batchIndex]!,
        })),
      );

      embeddedCount += batch.length;
    }

    return embeddedCount;
  }
}

export const chunkEmbeddingService = new ChunkEmbeddingService();
