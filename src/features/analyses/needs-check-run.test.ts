import { describe, expect, it } from "vitest";

import {
  getProgressDisplayStatus,
  needsCheckRun,
} from "@/features/analyses/needs-check-run";

describe("needsCheckRun", () => {
  it("returns true for indexing with autostart and pending checks", () => {
    expect(needsCheckRun("indexing", 5, 0, true)).toBe(true);
  });

  it("returns false for indexing without autostart", () => {
    expect(needsCheckRun("indexing", 5, 0, false)).toBe(false);
  });
});

describe("getProgressDisplayStatus", () => {
  it("shows checking while awaiting API even if server status is indexing", () => {
    expect(getProgressDisplayStatus("indexing", 5, 0, true)).toBe("checking");
  });

  it("keeps indexing when checks are not running", () => {
    expect(getProgressDisplayStatus("indexing", 5, 0, false)).toBe("indexing");
  });
});
