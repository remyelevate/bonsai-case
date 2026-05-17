import { createGroq } from "@ai-sdk/groq";

import type {
  AiAssessmentRequest,
  AiAssessmentResponse,
  AiCompletionClient,
} from "@/features/ai/types";
import { generateChecklistAssessment } from "@/features/ai/providers/structured-checklist-assessment";
import { env } from "@/lib/env";
import { AnalysisRunError } from "@/lib/errors";

export class GroqCompletionClient implements AiCompletionClient {
  private readonly groq;

  constructor(apiKey = env.GROQ_API_KEY) {
    if (!apiKey) {
      throw new AnalysisRunError(
        "GROQ_API_KEY is not configured. Add it to your environment to use the Groq provider.",
      );
    }

    this.groq = createGroq({ apiKey });
  }

  async assessChecklistItem(
    request: AiAssessmentRequest,
  ): Promise<AiAssessmentResponse> {
    return generateChecklistAssessment(this.groq(request.model), request);
  }
}
