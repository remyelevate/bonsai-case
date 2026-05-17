import { describe, expect, it } from "vitest";

import { EMBEDDING_DIMENSIONS } from "@/features/rag/constants";
import { formatPgVector } from "@/features/rag/format-pgvector";

describe("formatPgVector", () => {
  it("formats a vector literal for pgvector", () => {
    const values = Array.from({ length: EMBEDDING_DIMENSIONS }, (_, index) =>
      index === 0 ? 0.5 : 0,
    );

    expect(formatPgVector(values)).toBe(
      `[${values.join(",")}]`,
    );
  });

  it("rejects wrong dimensionality", () => {
    expect(() => formatPgVector([1, 2, 3])).toThrow(/1536/);
  });
});
