import { describe, expect, it } from "vitest";

import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GROQ_MODEL,
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OPENAI_MODEL,
} from "@/features/ai/constants";
import { resolvePrismaAiProvider } from "@/features/ai/provider-registry";

describe("AI provider configuration", () => {
  it("maps google to the Prisma google enum", () => {
    expect(resolvePrismaAiProvider("google")).toBe("google");
  });

  it("maps openai to the Prisma openai enum", () => {
    expect(resolvePrismaAiProvider("openai")).toBe("openai");
  });

  it("maps groq and ollama to Prisma enums", () => {
    expect(resolvePrismaAiProvider("groq")).toBe("groq");
    expect(resolvePrismaAiProvider("ollama")).toBe("ollama");
  });

  it("exposes stable default model identifiers", () => {
    expect(DEFAULT_GEMINI_MODEL).toBe("gemini-2.5-flash");
    expect(DEFAULT_OPENAI_MODEL).toBe("gpt-4o-mini");
    expect(DEFAULT_GROQ_MODEL).toBe("openai/gpt-oss-20b");
    expect(DEFAULT_OLLAMA_MODEL).toBe("gemma4");
  });
});
