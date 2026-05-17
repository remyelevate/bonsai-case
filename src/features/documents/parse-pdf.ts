import { PDFParse } from "pdf-parse";

import { ParsingError } from "@/lib/errors";
import type { ParsedPdfPage } from "@/features/documents/types";

export async function parsePdfPages(buffer: Buffer): Promise<ParsedPdfPage[]> {
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();

    const pages = result.pages
      .map((page) => ({
        pageNumber: page.num,
        content: page.text.trim(),
      }))
      .filter((page) => page.content.length > 0);

    if (pages.length === 0) {
      throw new ParsingError("No text could be extracted from the PDF.");
    }

    return pages;
  } catch (error) {
    if (error instanceof ParsingError) {
      throw error;
    }

    throw new ParsingError("Could not read the annual account PDF.", error);
  } finally {
    await parser.destroy();
  }
}

/**
 * Utility for tests and legacy single-blob text splits.
 */
export function splitTextIntoPages(text: string, pageCount: number): string[] {
  const formFeedSplit = text.split("\f").map((part) => part.trim());

  if (formFeedSplit.length >= pageCount) {
    return formFeedSplit.slice(0, pageCount);
  }

  if (pageCount === 1) {
    return [text];
  }

  const paragraphs = text.split(/\n{2,}/);
  const pages: string[] = [];
  const chunkSize = Math.max(1, Math.ceil(paragraphs.length / pageCount));

  for (let index = 0; index < pageCount; index += 1) {
    const start = index * chunkSize;
    const slice = paragraphs.slice(start, start + chunkSize);
    pages.push(slice.join("\n\n"));
  }

  return pages;
}
