import { describe, expect, it } from "vitest";

import { retrieveChunksLexically } from "@/features/rag/retrieve-for-checklist-item";
import type { ChunkWithId } from "@/features/rag/retrieve-chunks";

const chunks: ChunkWithId[] = [
  {
    chunkId: "a",
    chunkIndex: 0,
    pageNumber: 1,
    startOffset: 0,
    endOffset: 20,
    content: "balance sheet assets equity",
    score: 0,
  },
  {
    chunkId: "b",
    chunkIndex: 1,
    pageNumber: 2,
    startOffset: 0,
    endOffset: 20,
    content: "management report overview",
    score: 0,
  },
];

describe("retrieveChunksLexically", () => {
  it("returns chunks above minimum score threshold", () => {
    const retrieved = retrieveChunksLexically("balance sheet assets", chunks, {
      topK: 5,
      minScore: 0.1,
    });

    expect(retrieved.length).toBeGreaterThan(0);
    expect(retrieved[0]?.chunkId).toBe("a");
  });

  it("returns empty when nothing matches", () => {
    const retrieved = retrieveChunksLexically("zzzz", chunks, {
      topK: 5,
      minScore: 0.5,
    });

    expect(retrieved).toEqual([]);
  });
});
