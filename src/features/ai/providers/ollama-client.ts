import { createOpenAI } from "@ai-sdk/openai";

import type {
  AiAssessmentRequest,
  AiAssessmentResponse,
  AiCompletionClient,
} from "@/features/ai/types";
import { generateChecklistAssessment } from "@/features/ai/providers/structured-checklist-assessment";
import { env } from "@/lib/env";

/**
 * Ollama exposes an OpenAI-compatible API; we route through @ai-sdk/openai.
 */
export class OllamaCompletionClient implements AiCompletionClient {
  private readonly ollama;

  constructor(baseURL = env.OLLAMA_BASE_URL) {
    this.ollama = createOpenAI({
      baseURL,
      apiKey: "ollama",
    });
  }

  async assessChecklistItem(
    request: AiAssessmentRequest,
  ): Promise<AiAssessmentResponse> {
    return generateChecklistAssessment(this.ollama(request.model), request);
  }
}
