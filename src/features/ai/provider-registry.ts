import type { ConfiguredAiProvider } from "@/lib/env";
import { AiProvider } from "@/generated/prisma/enums";

export type { ConfiguredAiProvider };

export function resolvePrismaAiProvider(provider: ConfiguredAiProvider): AiProvider {
  switch (provider) {
    case "google":
      return AiProvider.google;
    case "openai":
      return AiProvider.openai;
    case "anthropic":
      return AiProvider.anthropic;
    case "azure":
      return AiProvider.azure;
    case "groq":
      return AiProvider.groq;
    case "ollama":
      return AiProvider.ollama;
    default: {
      const exhaustive: never = provider;
      return exhaustive;
    }
  }
}
