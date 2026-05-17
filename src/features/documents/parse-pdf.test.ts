import { describe, expect, it } from "vitest";

import { splitTextIntoPages } from "@/features/documents/parse-pdf";

describe("splitTextIntoPages", () => {
  it("splits on form-feed markers when present", () => {
    const pages = splitTextIntoPages("Page one\fPage two\fPage three", 3);

    expect(pages).toEqual(["Page one", "Page two", "Page three"]);
  });

  it("returns a single page when page count is one", () => {
    expect(splitTextIntoPages("Only page", 1)).toEqual(["Only page"]);
  });
});
