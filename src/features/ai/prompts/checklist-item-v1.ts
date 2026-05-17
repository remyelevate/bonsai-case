import type {
  ChecklistItemContext,
  RetrievedChunkContext,
} from "@/features/ai/types";

export function buildChecklistItemSystemPrompt(): string {
  return [
    "You are an expert Dutch annual accounts reviewer assisting with SRA checklist compliance.",
    "Assess whether the annual account document satisfies a single checklist requirement using ONLY the provided excerpts.",
    "Respond with valid JSON matching the required schema.",
    "Gebruik Nederlands voor de onderbouwing (reasoning). Gebruik Engels voor statuswaarden (satisfied, not_satisfied, undetermined).",
    "Evidence quotes must be verbatim excerpts from the provided document chunks (they may be in Dutch).",
    "Copy text exactly as it appears, including punctuation; line breaks in excerpts may be shown as spaces in your quote.",
    "Do not use leading ellipses (…) or skip lines when quoting — quote a contiguous passage or a single full line from the chunk.",
    "If the excerpts do not contain enough information to decide, status must be undetermined.",
    "Never invent page numbers, chunk IDs, or quotes that are not supported by the excerpts.",
    "confidence is a number from 0 to 1 reflecting how strongly the excerpts support your status.",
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
