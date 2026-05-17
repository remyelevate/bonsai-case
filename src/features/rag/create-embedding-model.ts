import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { EmbeddingModel } from "ai";

import {
  resolveEmbeddingConfig,
  type ResolvedEmbeddingConfig,
} from "@/features/rag/resolve-embedding-model";
import { env } from "@/lib/env";
import { AnalysisRunError } from "@/lib/errors";

export function createEmbeddingModel(
  config: ResolvedEmbeddingConfig = resolveEmbeddingConfig(),
): EmbeddingModel {
  switch (config.provider) {
    case "openai": {
      if (!env.OPENAI_API_KEY) {
        throw new AnalysisRunError(
          "OPENAI_API_KEY is required for OpenAI embeddings.",
        );
      }

      const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY });
      return openai.embedding(config.modelId);
    }
    case "google": {
      if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
        throw new AnalysisRunError(
          "GOOGLE_GENERATIVE_AI_API_KEY is required for Google embeddings.",
        );
      }

      const google = createGoogleGenerativeAI({
        apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
      });

      return google.textEmbeddingModel(config.modelId);
    }
    default: {
      const exhaustive: never = config.provider;
      throw new AnalysisRunError(`Unknown embedding provider: ${exhaustive}`);
    }
  }
}
