import { createGoogleGenerativeAI } from "@ai-sdk/google";

import type {
  AiAssessmentRequest,
  AiAssessmentResponse,
  AiCompletionClient,
} from "@/features/ai/types";
import { generateChecklistAssessment } from "@/features/ai/providers/structured-checklist-assessment";
import { env } from "@/lib/env";
import { AnalysisRunError } from "@/lib/errors";

export class GeminiCompletionClient implements AiCompletionClient {
  private readonly google;

  constructor(apiKey = env.GOOGLE_GENERATIVE_AI_API_KEY) {
    if (!apiKey) {
      throw new AnalysisRunError(
        "GOOGLE_GENERATIVE_AI_API_KEY is not configured. Get a free key at https://aistudio.google.com/apikey",
      );
    }

    this.google = createGoogleGenerativeAI({ apiKey });
  }

  async assessChecklistItem(
    request: AiAssessmentRequest,
  ): Promise<AiAssessmentResponse> {
    return generateChecklistAssessment(
      this.google(request.model),
      request,
    );
  }
}
