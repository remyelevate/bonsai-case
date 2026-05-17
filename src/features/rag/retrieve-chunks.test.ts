import { describe, expect, it } from "vitest";

import { rankChunksByQuery } from "@/features/rag/retrieve-chunks";
import type { ChunkWithId } from "@/features/rag/retrieve-chunks";

const chunks: ChunkWithId[] = [
  {
    chunkId: "a",
    chunkIndex: 0,
    pageNumber: 1,
    startOffset: 0,
    endOffset: 10,
    content: "balance sheet assets liabilities",
    score: 0,
  },
  {
    chunkId: "b",
    chunkIndex: 1,
    pageNumber: 2,
    startOffset: 0,
    endOffset: 10,
    content: "management report introduction",
    score: 0,
  },
];

describe("rankChunksByQuery", () => {
  it("ranks chunks with higher token overlap first", () => {
    const ranked = rankChunksByQuery("balance sheet", chunks, 2);

    expect(ranked[0]?.chunkId).toBe("a");
    expect(ranked[0]?.score).toBeGreaterThan(0);
  });

  it("returns empty array when query has no useful tokens", () => {
    expect(rankChunksByQuery("a", chunks)).toEqual([]);
  });

  it("boosts chunks that contain multi-word phrases even with weak token overlap", () => {
    const relatedPartyChunks: ChunkWithId[] = [
      {
        chunkId: "c",
        chunkIndex: 0,
        pageNumber: 53,
        startOffset: 0,
        endOffset: 40,
        content: "Saldo met verbonden partijen en deelnemingen € 0,0 mln",
        score: 0,
      },
      {
        chunkId: "d",
        chunkIndex: 1,
        pageNumber: 4,
        startOffset: 0,
        endOffset: 40,
        content: "Vorderingen op openbare lichamen 0.000 0.000",
        score: 0,
      },
    ];

    const ranked = rankChunksByQuery(
      "verbonden partij marktcondities transacties",
      relatedPartyChunks,
      2,
      { boostPhrases: ["verbonden partijen", "normale marktcondities"] },
    );

    expect(ranked[0]?.chunkId).toBe("c");
    expect(ranked[0]?.score).toBeGreaterThan(ranked[1]?.score ?? 0);
  });
});
