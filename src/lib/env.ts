import { z } from "zod";

const aiProviderSchema = z.enum([
  "google",
  "openai",
  "anthropic",
  "azure",
  "groq",
  "ollama",
]);

export type ConfiguredAiProvider = z.infer<typeof aiProviderSchema>;

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  STORAGE_PATH: z.string().min(1).default("./storage"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(26_214_400),
  AI_PROVIDER: aiProviderSchema.optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  GROQ_API_KEY: z.string().min(1).optional(),
  OLLAMA_BASE_URL: z.string().url().default("http://127.0.0.1:11434/v1"),
  AI_MODEL: z.string().min(1).optional(),
  /** Embedding model id (OpenAI or Google). Defaults from available API keys. */
  EMBEDDING_MODEL: z.string().min(1).optional(),
  RAG_TOP_K: z.coerce.number().int().positive().default(12),
  RAG_MIN_SCORE: z.coerce.number().min(0).max(1).default(0.28),
  /** Checklist items assessed per API request (keeps each call under HTTP timeouts). */
  CHECK_BATCH_SIZE: z.coerce.number().int().positive().default(3),
  /** Minimum delay between AI calls (provider-specific default when unset). */
  CHECK_DELAY_MS: z.coerce.number().int().nonnegative().optional(),
  /** Extra retries when the provider returns quota / rate-limit errors. */
  AI_RATE_LIMIT_MAX_ATTEMPTS: z.coerce.number().int().positive().default(6),
});

function defaultAiProvider(nodeEnv: z.infer<typeof envSchema>["NODE_ENV"]): ConfiguredAiProvider {
  if (nodeEnv === "test") {
    return "google";
  }

  return "openai";
}

function defaultCheckBatchSize(_provider: ConfiguredAiProvider): number {
  return 3;
}

function defaultCheckDelayMs(provider: ConfiguredAiProvider): number {
  switch (provider) {
    case "google":
      return 3_500;
    case "openai":
      return 500;
    default:
      return 500;
  }
}

function parseEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.flatten().fieldErrors;
    console.error("Invalid environment variables:", formatted);
    throw new Error("Invalid environment variables");
  }

  const parsed = result.data;
  const AI_PROVIDER = parsed.AI_PROVIDER ?? defaultAiProvider(parsed.NODE_ENV);

  return {
    ...parsed,
    AI_PROVIDER,
    CHECK_BATCH_SIZE:
      parsed.CHECK_BATCH_SIZE ?? defaultCheckBatchSize(AI_PROVIDER),
    CHECK_DELAY_MS:
      parsed.CHECK_DELAY_MS ?? defaultCheckDelayMs(AI_PROVIDER),
  };
}

export const env = parseEnv();
