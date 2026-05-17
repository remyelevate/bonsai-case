import type { RetrievedChunkContext } from "@/features/ai/types";
import type { ChunkWithId } from "@/features/rag/retrieve-chunks";

export function expandChunkContext(
  retrieved: RetrievedChunkContext[],
  allChunks: ChunkWithId[],
  maxChunks: number,
): RetrievedChunkContext[] {
  if (retrieved.length === 0 || maxChunks <= retrieved.length) {
    return retrieved.slice(0, maxChunks);
  }

  const chunkById = new Map(allChunks.map((chunk) => [chunk.chunkId, chunk]));
  const seen = new Set(retrieved.map((chunk) => chunk.chunkId));
  const expanded: RetrievedChunkContext[] = [...retrieved];

  for (const item of retrieved) {
    const source = chunkById.get(item.chunkId);

    if (!source) {
      continue;
    }

    const neighbors = allChunks.filter(
      (chunk) =>
        chunk.pageNumber === source.pageNumber &&
        Math.abs(chunk.chunkIndex - source.chunkIndex) >= 1 &&
        Math.abs(chunk.chunkIndex - source.chunkIndex) <= 2,
    );

    for (const neighbor of neighbors) {
      if (seen.has(neighbor.chunkId) || expanded.length >= maxChunks) {
        continue;
      }

      seen.add(neighbor.chunkId);
      expanded.push({
        chunkId: neighbor.chunkId,
        pageNumber: neighbor.pageNumber,
        content: neighbor.content,
      });
    }
  }

  return expanded;
}
