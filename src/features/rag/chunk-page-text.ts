import type { DocumentChunkCandidate } from "@/features/rag/types";

const DEFAULT_MAX_CHUNK_CHARS = 2_000;

export function chunkPageText(
  pageNumber: number,
  content: string,
  maxChunkChars: number = DEFAULT_MAX_CHUNK_CHARS,
): DocumentChunkCandidate[] {
  const normalized = content.replace(/\r\n/g, "\n").trim();

  if (!normalized) {
    return [];
  }

  const paragraphs = normalized.split(/\n{2,}/).map((part) => part.trim());
  const chunks: DocumentChunkCandidate[] = [];
  let buffer = "";
  let chunkIndex = 0;
  let startOffset = 0;

  const flush = (endOffset: number) => {
    const trimmed = buffer.trim();
    if (!trimmed) {
      return;
    }

    chunks.push({
      chunkIndex,
      pageNumber,
      startOffset,
      endOffset,
      content: trimmed,
    });

    chunkIndex += 1;
    buffer = "";
    startOffset = endOffset;
  };

  let cursor = 0;

  for (const paragraph of paragraphs) {
    const paragraphStart = cursor;
    cursor += paragraph.length + 2;

    const candidate =
      buffer.length === 0 ? paragraph : `${buffer}\n\n${paragraph}`;

    if (candidate.length <= maxChunkChars) {
      buffer = candidate;
      continue;
    }

    if (buffer.length > 0) {
      flush(paragraphStart);
    }

    if (paragraph.length <= maxChunkChars) {
      buffer = paragraph;
      startOffset = paragraphStart;
      continue;
    }

    let offset = paragraphStart;

    for (let index = 0; index < paragraph.length; index += maxChunkChars) {
      const slice = paragraph.slice(index, index + maxChunkChars);
      chunks.push({
        chunkIndex,
        pageNumber,
        startOffset: offset,
        endOffset: offset + slice.length,
        content: slice.trim(),
      });
      chunkIndex += 1;
      offset += slice.length;
    }

    buffer = "";
    startOffset = cursor;
  }

  flush(cursor);

  return chunks;
}
