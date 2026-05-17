import { describe, expect, it } from "vitest";

import { DEFAULT_SRA_CHECKLIST_VERSION } from "@/features/checklist/constants";
import { loadDefaultSraChecklist } from "@/features/checklist/load-default-sra-checklist";
import { parseSraChecklist } from "@/features/checklist/parse-excel";
import { filterChecklistItemsByCompanyType } from "@/features/checklist/filter-company-type";

describe("loadDefaultSraChecklist", () => {
  it("loads and parses the built-in checklist with i+d rows", async () => {
    const loaded = await loadDefaultSraChecklist();

    expect(loaded.version).toBe(DEFAULT_SRA_CHECKLIST_VERSION);
    expect(loaded.buffer.byteLength).toBeGreaterThan(0);

    const items = parseSraChecklist(loaded.buffer);
    const filtered = filterChecklistItemsByCompanyType(items, "i+d");

    expect(filtered.length).toBeGreaterThan(100);
    expect(
      filtered.every(
        (row) => row.companyType.trim().toLowerCase() === "i+d",
      ),
    ).toBe(true);
  });
});
