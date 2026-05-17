import { describe, expect, it } from "vitest";

import {
  countCheckResultsInScope,
  getChecklistItemsInScope,
  resolveCheckTargetCount,
} from "@/features/analyses/check-item-limit";

describe("check-item-limit", () => {
  it("returns the full count when no limit is set", () => {
    expect(resolveCheckTargetCount(120, undefined)).toBe(120);
  });

  it("caps the target count at the configured limit", () => {
    expect(resolveCheckTargetCount(120, 10)).toBe(10);
    expect(resolveCheckTargetCount(5, 10)).toBe(5);
  });

  it("scopes checklist items and results to the first N rows", () => {
    const items = [
      { id: "a", rowIndex: 1 },
      { id: "b", rowIndex: 2 },
      { id: "c", rowIndex: 3 },
    ];

    const scoped = getChecklistItemsInScope(items, 2);
    const scopedIds = new Set(scoped.map((item) => item.id));

    expect(scoped).toHaveLength(2);
    expect(
      countCheckResultsInScope(
        [
          { checklistItemId: "a" },
          { checklistItemId: "c" },
        ],
        scopedIds,
      ),
    ).toBe(1);
  });
});
