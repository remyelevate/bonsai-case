import { describe, expect, it } from "vitest";

import { chunkPageText } from "@/features/rag/chunk-page-text";

describe("chunkPageText", () => {
  it("returns empty array for blank content", () => {
    expect(chunkPageText(1, "   ")).toEqual([]);
  });

  it("preserves page number on each chunk", () => {
    const chunks = chunkPageText(3, "Alpha paragraph.\n\nBeta paragraph.", 20);

    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.every((chunk) => chunk.pageNumber === 3)).toBe(true);
  });

  it("splits long paragraphs into multiple chunks", () => {
    const longText = "word ".repeat(400).trim();
    const chunks = chunkPageText(1, longText, 100);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]?.content.length).toBeLessThanOrEqual(100);
  });
});
