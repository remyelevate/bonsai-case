import { describe, expect, it } from "vitest";

import {
  getRetryAfterMsFromError,
  isRateLimitError,
  isRateLimitErrorMessage,
  parseRetryAfterMsFromMessage,
} from "@/features/ai/parse-rate-limit-error";

describe("parse-rate-limit-error", () => {
  it("detects quota messages", () => {
    expect(
      isRateLimitErrorMessage(
        "Quota exceeded for metric: generate_content_free_tier_requests",
      ),
    ).toBe(true);
  });

  it("parses Google retry delay", () => {
    expect(
      parseRetryAfterMsFromMessage("Please retry in 12.246061367s."),
    ).toBe(12_247);
  });

  it("reads retry delay from nested errors", () => {
    const error = new Error("Failed after 3 attempts", {
      cause: new Error("Please retry in 5.5s"),
    });

    expect(isRateLimitError(error)).toBe(true);
    expect(getRetryAfterMsFromError(error, 10_000)).toBe(5_500);
  });
});
