import { createOpenAI } from "@ai-sdk/openai";

import type {
  AiAssessmentRequest,
  AiAssessmentResponse,
  AiCompletionClient,
} from "@/features/ai/types";
import { generateChecklistAssessment } from "@/features/ai/providers/structured-checklist-assessment";
import { env } from "@/lib/env";
import { AnalysisRunError } from "@/lib/errors";

export class OpenAiCompletionClient implements AiCompletionClient {
  private readonly openai;

  constructor(apiKey = env.OPENAI_API_KEY) {
    if (!apiKey) {
      throw new AnalysisRunError(
        "OPENAI_API_KEY is not configured. Add it to your environment to use the OpenAI provider.",
      );
    }

    this.openai = createOpenAI({ apiKey });
  }

  async assessChecklistItem(
    request: AiAssessmentRequest,
  ): Promise<AiAssessmentResponse> {
    return generateChecklistAssessment(this.openai(request.model), request);
  }
}
