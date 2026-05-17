import { describe, expect, it } from "vitest";

import {
  isIdPlusApplicabilityMarker,
  normalizeApplicabilityMarker,
} from "@/features/checklist/parse-sra-mkb-xlsm";

describe("SRA MKB applicability markers", () => {
  it("recognizes i+d variants", () => {
    expect(isIdPlusApplicabilityMarker("i + d")).toBe(true);
    expect(isIdPlusApplicabilityMarker("i+d")).toBe(true);
    expect(isIdPlusApplicabilityMarker("i + d*")).toBe(true);
    expect(isIdPlusApplicabilityMarker("a")).toBe(false);
  });

  it("normalizes spacing and asterisks", () => {
    expect(normalizeApplicabilityMarker(" i + d* ")).toBe("i+d");
  });
});
