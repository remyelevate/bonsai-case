import { beforeEach, describe, expect, it, vi } from "vitest";

const mockEnv = vi.hoisted(() => ({
  EMBEDDING_MODEL: undefined as string | undefined,
  OPENAI_API_KEY: undefined as string | undefined,
  GOOGLE_GENERATIVE_AI_API_KEY: undefined as string | undefined,
}));

vi.mock("@/lib/env", () => ({
  env: mockEnv,
}));

import { resolveEmbeddingConfig } from "@/features/rag/resolve-embedding-model";

describe("resolveEmbeddingConfig", () => {
  beforeEach(() => {
    mockEnv.EMBEDDING_MODEL = undefined;
    mockEnv.OPENAI_API_KEY = undefined;
    mockEnv.GOOGLE_GENERATIVE_AI_API_KEY = undefined;
  });

  it("prefers OpenAI when its API key is set", () => {
    mockEnv.OPENAI_API_KEY = "sk-test";
    mockEnv.GOOGLE_GENERATIVE_AI_API_KEY = "google-test";

    expect(resolveEmbeddingConfig()).toEqual({
      provider: "openai",
      modelId: "text-embedding-3-small",
    });
  });

  it("uses Google when only its API key is set", () => {
    mockEnv.GOOGLE_GENERATIVE_AI_API_KEY = "google-test";

    expect(resolveEmbeddingConfig()).toEqual({
      provider: "google",
      modelId: "gemini-embedding-001",
    });
  });
});
