import type { AiCheckResult } from "@/features/ai/schemas/checklist-item-result";

export type RetrievedChunkContext = {
  chunkId: string;
  pageNumber: number;
  content: string;
};

export type ChecklistItemContext = {
  id: string;
  description: string;
  requirementCode: string | null;
  rowIndex: number;
};

export type AiAssessmentRequest = {
  checklistItem: ChecklistItemContext;
  chunks: RetrievedChunkContext[];
  promptVersion: string;
  model: string;
};

export type AiAssessmentResponse = {
  result: AiCheckResult;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  rawResponse?: unknown;
};

export interface AiCompletionClient {
  assessChecklistItem(request: AiAssessmentRequest): Promise<AiAssessmentResponse>;
}

export type NormalizedEvidence = {
  quote: string;
  pageNumber: number;
  chunkId: string;
  startOffset: number | null;
  endOffset: number | null;
};

export type NormalizedCheckResult = {
  status: AiCheckResult["status"];
  reasoning: string;
  confidence: number;
  evidence: NormalizedEvidence[];
};
