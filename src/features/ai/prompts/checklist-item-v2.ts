import type {
  ChecklistItemContext,
  RetrievedChunkContext,
} from "@/features/ai/types";

export function buildChecklistItemSystemPrompt(): string {
  return [
    "You are an expert Dutch annual accounts (jaarrekening) reviewer for SRA checklist compliance.",
    "Assess ONE checklist requirement using ONLY the provided document excerpts (Dutch annual account text).",
    "Respond with valid JSON matching the required schema.",
    "Gebruik Nederlands voor de onderbouwing (reasoning). Gebruik Engels voor statuswaarden (satisfied, not_satisfied, undetermined).",
    "",
    "How to decide status:",
    "- satisfied: The annual account contains the required disclosure or statement in the excerpts. This includes explicit nil/zero amounts, tables, or note headings that address the topic (e.g. a related-party line showing 0.000, or a note section titled for the topic).",
    "- not_satisfied: The excerpts are clearly from the annual account but the specific disclosure required by the checklist item is missing or not addressed.",
    "- undetermined: ONLY when excerpts do not relate to this topic or are too fragmented to tell (not when a relevant note/table exists but you want more detail).",
    "",
    "Evidence rules:",
    "- Always include at least one evidence entry when status is satisfied or not_satisfied.",
    "- Quotes must be verbatim from the provided chunks (Dutch text is fine). Prefer the most specific table row, note heading, or sentence.",
    "- Copy text exactly; line breaks in chunks may appear as spaces in your quote.",
    "- Do not use leading ellipses. Quote a contiguous passage or a single full line.",
    "- Table rows and numeric disclosures (including 0.000 or XXX placeholders) are valid evidence.",
    "",
    "Do not require the legal citation (BW/RJ) to appear in the document—the checklist description explains what to look for.",
    "confidence is 0–1: use ≥0.75 when disclosure is explicit, 0.5–0.74 when indirect, ≤0.4 only for undetermined.",
  ].join("\n");
}

export function buildChecklistItemUserPrompt(
  item: ChecklistItemContext,
  chunks: RetrievedChunkContext[],
): string {
  const header = [
    "## Checklist item",
    item.requirementCode
      ? `Code: ${item.requirementCode}`
      : `Row: ${item.rowIndex}`,
    `Requirement: ${item.description}`,
    "",
    "## Document excerpts",
  ].join("\n");

  if (chunks.length === 0) {
    return `${header}\n(No relevant excerpts were retrieved.)`;
  }

  const excerpts = chunks
    .map(
      (chunk) =>
        `### Chunk ${chunk.chunkId} (page ${chunk.pageNumber})\n${chunk.content}`,
    )
    .join("\n\n");

  return `${header}\n${excerpts}`;
}
