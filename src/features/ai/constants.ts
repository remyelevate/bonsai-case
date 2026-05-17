export const CHECKLIST_ITEM_PROMPT_VERSION = "checklist-item-v2";

/** Free-tier friendly; override via AI_MODEL if quota errors occur. */
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
/** Groq default — must support json_schema (see console.groq.com/docs/structured-outputs). */
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
/** Local dev default — run `ollama pull gemma4` before checks. */
export const DEFAULT_OLLAMA_MODEL = "gemma4";
