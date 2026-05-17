import { embedMany } from "ai";

import {
  EMBEDDING_BATCH_SIZE,
  EMBEDDING_DIMENSIONS,
} from "@/features/rag/constants";
import { createEmbeddingModel } from "@/features/rag/create-embedding-model";
import {
  resolveEmbeddingConfig,
  type ResolvedEmbeddingConfig,
} from "@/features/rag/resolve-embedding-model";

export type EmbedPurpose = "document" | "query";

export async function embedTexts(
  texts: string[],
  purpose: EmbedPurpose = "document",
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const config = resolveEmbeddingConfig();
  const model = createEmbeddingModel(config);
  const embeddings: number[][] = [];

  for (let index = 0; index < texts.length; index += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(index, index + EMBEDDING_BATCH_SIZE);
    const { embeddings: batchEmbeddings } = await embedMany({
      model,
      values: batch,
      providerOptions: buildProviderOptions(config, purpose),
    });

    for (const vector of batchEmbeddings) {
      if (vector.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
          `Embedding model returned ${vector.length} dimensions; expected ${EMBEDDING_DIMENSIONS}.`,
        );
      }

      embeddings.push(vector);
    }
  }

  return embeddings;
}

function buildProviderOptions(
  config: ResolvedEmbeddingConfig,
  purpose: EmbedPurpose,
) {
  if (config.provider !== "google") {
    return undefined;
  }

  return {
    google: {
      outputDimensionality: EMBEDDING_DIMENSIONS,
      taskType:
        purpose === "query" ? ("RETRIEVAL_QUERY" as const) : ("RETRIEVAL_DOCUMENT" as const),
    },
  };
}
