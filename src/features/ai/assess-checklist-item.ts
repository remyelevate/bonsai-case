import {
  normalizeCheckResult,
  undeterminedResult,
} from "@/features/ai/normalize-check-result";
import type {
  AiCompletionClient,
  AiAssessmentRequest,
  ChecklistItemContext,
  NormalizedCheckResult,
  RetrievedChunkContext,
} from "@/features/ai/types";

export async function assessChecklistItemWithRag(
  checklistItem: ChecklistItemContext,
  retrievedChunks: RetrievedChunkContext[],
  client: AiCompletionClient,
  options: {
    model: string;
    promptVersion: string;
  },
): Promise<{
  normalized: NormalizedCheckResult;
  rawResponse?: unknown;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  skippedAi: boolean;
}> {
  if (retrievedChunks.length === 0) {
    return {
      normalized: undeterminedResult(
        "Geen relevante documentfragmenten gevonden voor dit checklistitem.",
      ),
      latencyMs: 0,
      skippedAi: true,
    };
  }

  const request: AiAssessmentRequest = {
    checklistItem,
    chunks: retrievedChunks,
    model: options.model,
    promptVersion: options.promptVersion,
  };

  const response = await client.assessChecklistItem(request);
  const normalized = normalizeCheckResult(
    response.result,
    retrievedChunks,
  );

  return {
    normalized,
    rawResponse: response.rawResponse,
    inputTokens: response.inputTokens,
    outputTokens: response.outputTokens,
    latencyMs: response.latencyMs,
    skippedAi: false,
  };
}
