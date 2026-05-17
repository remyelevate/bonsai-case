import { generateObject } from "ai";
import type { LanguageModel } from "ai";

import {
  buildChecklistItemSystemPrompt,
  buildChecklistItemUserPrompt,
} from "@/features/ai/prompts/checklist-item-v2";
import { aiCheckResultSchema } from "@/features/ai/schemas/checklist-item-result";
import { withRateLimitRetry } from "@/features/ai/with-rate-limit-retry";
import type {
  AiAssessmentRequest,
  AiAssessmentResponse,
} from "@/features/ai/types";
import { env } from "@/lib/env";

export async function generateChecklistAssessment(
  model: LanguageModel,
  request: AiAssessmentRequest,
): Promise<AiAssessmentResponse> {
  const startedAt = Date.now();

  const { object, usage } = await withRateLimitRetry(
    () =>
      generateObject({
        model,
        schema: aiCheckResultSchema,
        system: buildChecklistItemSystemPrompt(),
        prompt: buildChecklistItemUserPrompt(
          request.checklistItem,
          request.chunks,
        ),
        maxRetries: 0,
      }),
    { maxAttempts: env.AI_RATE_LIMIT_MAX_ATTEMPTS },
  );

  return {
    result: object,
    inputTokens: usage?.inputTokens,
    outputTokens: usage?.outputTokens,
    latencyMs: Date.now() - startedAt,
    rawResponse: object,
  };
}
