import { EMBEDDING_DIMENSIONS } from "@/features/rag/constants";

export function formatPgVector(values: number[]): string {
  if (values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Embedding must have ${EMBEDDING_DIMENSIONS} dimensions, got ${values.length}.`,
    );
  }

  return `[${values.join(",")}]`;
}
