/** Must match `vector(1536)` in Prisma schema / pgvector column. */
export const EMBEDDING_DIMENSIONS = 1536;

export const EMBEDDING_BATCH_SIZE = 32;

/** Default retrieval when env vars are unset. */
export const DEFAULT_RAG_TOP_K = 12;

/** Minimum cosine similarity (0–1) for semantic matches. */
export const DEFAULT_RAG_MIN_SCORE = 0.28;

export const DEFAULT_OPENAI_EMBEDDING_MODEL = "text-embedding-3-small";
export const DEFAULT_GOOGLE_EMBEDDING_MODEL = "gemini-embedding-001";
