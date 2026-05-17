import { describe, expect, it } from "vitest";

import {
  findQuoteOffsets,
  normalizeCheckResult,
  undeterminedResult,
} from "@/features/ai/normalize-check-result";
import type { RetrievedChunkContext } from "@/features/ai/types";

const chunks: RetrievedChunkContext[] = [
  {
    chunkId: "chunk-1",
    pageNumber: 2,
    content: "The balance sheet shows total assets of EUR 1.2m.",
  },
];

describe("normalizeCheckResult", () => {
  it("forces undetermined when evidence is empty", () => {
    const normalized = normalizeCheckResult(
      {
        status: "satisfied",
        reasoning: "Looks fine.",
        confidence: 0.9,
        evidence: [],
      },
      chunks,
    );

    expect(normalized.status).toBe("undetermined");
    expect(normalized.evidence).toHaveLength(0);
  });

  it("keeps valid evidence linked to chunk and page", () => {
    const normalized = normalizeCheckResult(
      {
        status: "satisfied",
        reasoning: "Found in balance sheet.",
        confidence: 0.85,
        evidence: [
          {
            quote: "total assets of EUR 1.2m",
            pageNumber: 2,
            chunkId: "chunk-1",
          },
        ],
      },
      chunks,
    );

    expect(normalized.status).toBe("satisfied");
    expect(normalized.evidence).toHaveLength(1);
    expect(normalized.evidence[0]?.startOffset).toBeGreaterThanOrEqual(0);
  });

  it("accepts quotes when PDF line breaks are flattened to spaces", () => {
    const normalized = normalizeCheckResult(
      {
        status: "satisfied",
        reasoning: "Disclosure found.",
        confidence: 0.9,
        evidence: [
          {
            quote:
              "door daarin 'overige gegevens' toe te voegen waarin de controleverklaring wordt opgenomen.",
            pageNumber: 2,
            chunkId: "chunk-1",
          },
        ],
      },
      [
        {
          chunkId: "chunk-1",
          pageNumber: 2,
          content:
            "door daarin 'overige gegevens' toe te voegen\nwaarin de controleverklaring wordt opgenomen.",
        },
      ],
    );

    expect(normalized.status).toBe("satisfied");
    expect(normalized.evidence).toHaveLength(1);
    expect(normalized.evidence[0]?.quote).toContain("overige gegevens");
  });

  it("accepts quotes with leading ellipses when the core text matches", () => {
    const normalized = normalizeCheckResult(
      {
        status: "satisfied",
        reasoning: "No related-party transactions.",
        confidence: 0.7,
        evidence: [
          {
            quote: "… overige verbonden partijen 0.000 0.000",
            pageNumber: 19,
            chunkId: "chunk-1",
          },
        ],
      },
      [
        {
          chunkId: "chunk-1",
          pageNumber: 19,
          content: "‒ overige verbonden partijen 0.000 0.000\nTotaal leningen 0.000 0.000",
        },
      ],
    );

    expect(normalized.status).toBe("satisfied");
    expect(normalized.evidence).toHaveLength(1);
  });

  it("finds evidence in another retrieved chunk when chunkId is wrong", () => {
    const normalized = normalizeCheckResult(
      {
        status: "satisfied",
        reasoning: "Found elsewhere.",
        confidence: 0.8,
        evidence: [
          {
            quote: "total assets of EUR 1.2m",
            pageNumber: 3,
            chunkId: "wrong-chunk",
          },
        ],
      },
      [
        {
          chunkId: "chunk-1",
          pageNumber: 2,
          content: "Unrelated text.",
        },
        {
          chunkId: "chunk-2",
          pageNumber: 3,
          content: "The balance sheet shows total assets of EUR 1.2m.",
        },
      ],
    );

    expect(normalized.status).toBe("satisfied");
    expect(normalized.evidence[0]?.chunkId).toBe("chunk-2");
  });

  it("matches quotes with different dash characters", () => {
    const tableChunk: RetrievedChunkContext[] = [
      {
        chunkId: "chunk-table",
        pageNumber: 20,
        content: "– overige verbonden partijen 0.000 0.000 0.000",
      },
    ];

    const normalized = normalizeCheckResult(
      {
        status: "satisfied",
        reasoning: "Related-party line is disclosed with nil amounts.",
        confidence: 0.8,
        evidence: [
          {
            quote: "- overige verbonden partijen 0.000",
            pageNumber: 20,
            chunkId: "chunk-table",
          },
        ],
      },
      tableChunk,
    );

    expect(normalized.status).toBe("satisfied");
    expect(normalized.evidence).toHaveLength(1);
  });

  it("drops evidence that cannot be matched in any retrieved chunk", () => {
    const normalized = normalizeCheckResult(
      {
        status: "not_satisfied",
        reasoning: "Missing disclosure.",
        confidence: 0.7,
        evidence: [
          {
            quote: "this text does not appear in any excerpt",
            pageNumber: 2,
            chunkId: "unknown",
          },
        ],
      },
      chunks,
    );

    expect(normalized.status).toBe("undetermined");
    expect(normalized.evidence).toHaveLength(0);
  });
});

describe("findQuoteOffsets", () => {
  it("matches across newline differences in PDF text", () => {
    const match = findQuoteOffsets(
      "Uw gemeente heeft de afgelopen jaren de controleverklaring gepubliceerd.",
      "Uw gemeente heeft de afgelopen jaren de\ncontroleverklaring gepubliceerd.",
    );

    expect(match).not.toBeNull();
    expect(match?.matchedQuote).toContain("controleverklaring");
  });
});

describe("undeterminedResult", () => {
  it("returns zero confidence undetermined result", () => {
    const result = undeterminedResult("No context.");

    expect(result.status).toBe("undetermined");
    expect(result.confidence).toBe(0);
  });
});
