import {
  DEFAULT_GOOGLE_EMBEDDING_MODEL,
  DEFAULT_OPENAI_EMBEDDING_MODEL,
} from "@/features/rag/constants";
import { env } from "@/lib/env";
import { AnalysisRunError } from "@/lib/errors";

export type ResolvedEmbeddingConfig = {
  provider: "openai" | "google";
  modelId: string;
};

export function resolveEmbeddingConfig(): ResolvedEmbeddingConfig {
  if (env.EMBEDDING_MODEL) {
    return inferEmbeddingProvider(env.EMBEDDING_MODEL);
  }

  if (env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      modelId: DEFAULT_OPENAI_EMBEDDING_MODEL,
    };
  }

  if (env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return {
      provider: "google",
      modelId: DEFAULT_GOOGLE_EMBEDDING_MODEL,
    };
  }

  throw new AnalysisRunError(
    "Semantic search requires embeddings. Set OPENAI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY, or configure EMBEDDING_MODEL with a supported provider.",
  );
}

function inferEmbeddingProvider(modelId: string): ResolvedEmbeddingConfig {
  const normalized = modelId.toLowerCase();

  if (
    normalized.includes("text-embedding") ||
    normalized.startsWith("openai/")
  ) {
    if (!env.OPENAI_API_KEY) {
      throw new AnalysisRunError(
        "OPENAI_API_KEY is required for OpenAI embedding models.",
      );
    }

    return {
      provider: "openai",
      modelId: modelId.replace(/^openai\//, ""),
    };
  }

  if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new AnalysisRunError(
      "GOOGLE_GENERATIVE_AI_API_KEY is required for Google embedding models.",
    );
  }

  return {
    provider: "google",
    modelId: modelId.replace(/^google\//, ""),
  };
}
