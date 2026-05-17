import { describe, expect, it } from "vitest";

import { mergeRetrievedChunks } from "@/features/rag/merge-retrieved-chunks";

describe("mergeRetrievedChunks", () => {
  it("deduplicates by chunk id and keeps the highest score", () => {
    const merged = mergeRetrievedChunks(
      [
        {
          chunkId: "a",
          pageNumber: 1,
          content: "semantic hit",
          score: 0.62,
        },
      ],
      [
        {
          chunkId: "a",
          pageNumber: 1,
          content: "semantic hit",
          score: 0.81,
        },
        {
          chunkId: "b",
          pageNumber: 2,
          content: "lexical hit",
          score: 0.5,
        },
      ],
      2,
    );

    expect(merged).toHaveLength(2);
    expect(merged[0]?.chunkId).toBe("a");
    expect(merged[1]?.chunkId).toBe("b");
  });
});
