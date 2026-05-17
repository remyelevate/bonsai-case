import { describe, expect, it } from "vitest";

import {
  filterChecklistItemsByCompanyType,
  rowMatchesCompanyType,
} from "@/features/checklist/filter-company-type";
import type { ParsedChecklistRow } from "@/features/checklist/types";

const rows: ParsedChecklistRow[] = [
  {
    rowIndex: 2,
    requirementCode: "A1",
    description: "First",
    companyType: "I+D",
    rawRowData: {},
  },
  {
    rowIndex: 3,
    requirementCode: "B1",
    description: "Second",
    companyType: "bv",
    rawRowData: {},
  },
  {
    rowIndex: 4,
    requirementCode: "C1",
    description: "Third",
    companyType: " i+d ",
    rawRowData: {},
  },
];

describe("filterChecklistItemsByCompanyType", () => {
  it("keeps only rows matching i+d (case-insensitive)", () => {
    const filtered = filterChecklistItemsByCompanyType(rows);

    expect(filtered).toHaveLength(2);
    expect(filtered.map((row) => row.rowIndex)).toEqual([2, 4]);
  });

  it("matches i+d when listed with other company types", () => {
    expect(rowMatchesCompanyType("BV, I+D")).toBe(true);
    expect(rowMatchesCompanyType("i+d; bv")).toBe(true);
    expect(rowMatchesCompanyType("bv")).toBe(false);
  });
});
