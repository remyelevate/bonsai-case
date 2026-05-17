import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OPENAI_MODEL,
} from "@/features/ai/constants";
import type { ConfiguredAiProvider } from "@/lib/env";
import { env } from "@/lib/env";

export function resolveAiModel(
  provider: ConfiguredAiProvider = env.AI_PROVIDER,
): string {
  if (env.AI_MODEL) {
    return env.AI_MODEL;
  }

  switch (provider) {
    case "google":
      return DEFAULT_GEMINI_MODEL;
    case "openai":
      return DEFAULT_OPENAI_MODEL;
    case "groq":
      return DEFAULT_GROQ_MODEL;
    case "ollama":
      return DEFAULT_OLLAMA_MODEL;
    default:
      return DEFAULT_GROQ_MODEL;
  }
}
