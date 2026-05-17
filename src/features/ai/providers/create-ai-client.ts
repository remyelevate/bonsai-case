import { CHECKLIST_ITEM_PROMPT_VERSION } from "@/features/ai/constants";
import { GroqCompletionClient } from "@/features/ai/providers/groq-client";
import { GeminiCompletionClient } from "@/features/ai/providers/gemini-client";
import { OllamaCompletionClient } from "@/features/ai/providers/ollama-client";
import { OpenAiCompletionClient } from "@/features/ai/providers/openai-client";
import type { AiCompletionClient } from "@/features/ai/types";
import type { ConfiguredAiProvider } from "@/lib/env";
import { env } from "@/lib/env";
import { AnalysisRunError } from "@/lib/errors";

export type { ConfiguredAiProvider } from "@/lib/env";
export { resolvePrismaAiProvider } from "@/features/ai/provider-registry";

export function createAiClient(
  provider: ConfiguredAiProvider = env.AI_PROVIDER,
): AiCompletionClient {
  switch (provider) {
    case "google":
      return new GeminiCompletionClient();
    case "openai":
      return new OpenAiCompletionClient();
    case "groq":
      return new GroqCompletionClient();
    case "ollama":
      return new OllamaCompletionClient();
    case "anthropic":
    case "azure":
      throw new AnalysisRunError(
        `AI provider "${provider}" is not implemented yet. Use groq, ollama, google, or openai.`,
      );
    default: {
      const exhaustive: never = provider;
      throw new AnalysisRunError(`Unknown AI provider: ${exhaustive}`);
    }
  }
}

export function createDefaultAiClient(): AiCompletionClient {
  return createAiClient();
}

export function getDefaultPromptVersion(): string {
  return CHECKLIST_ITEM_PROMPT_VERSION;
}
