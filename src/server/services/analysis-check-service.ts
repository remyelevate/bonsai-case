import {
  AiRunStatus,
  AnalysisStatus,
  CheckResultStatus,
} from "@/generated/prisma/enums";
import { assessChecklistItemWithRag } from "@/features/ai/assess-checklist-item";
import { CHECKLIST_ITEM_PROMPT_VERSION } from "@/features/ai/constants";
import { createDefaultAiClient } from "@/features/ai/providers/create-ai-client";
import { resolvePrismaAiProvider } from "@/features/ai/provider-registry";
import { resolveAiModel } from "@/features/ai/resolve-ai-model";
import type { AiCompletionClient } from "@/features/ai/types";
import { buildChecklistRetrievalQuery } from "@/features/rag/build-checklist-retrieval-query";
import { chunkRetrievalService } from "@/server/services/chunk-retrieval-service";
import type { ChunkWithId } from "@/features/rag/retrieve-chunks";
import { resolveCheckTargetCount } from "@/features/analyses/check-item-limit";
import type { AnalysisCheckProgress } from "@/features/analyses/check-progress";
import { AiRateLimitError, AnalysisRunError, NotFoundError } from "@/lib/errors";
import { env } from "@/lib/env";
import { analysisRepository } from "@/server/services/analysis-repository";
import { toAnalysisDetailView } from "@/server/services/analysis-mapper";
import { analysisService } from "@/server/services/analysis-service";
import { userSettingsService } from "@/server/services/user-settings-service";

const CHECKABLE_STATUSES: AnalysisStatus[] = [
  AnalysisStatus.indexing,
  AnalysisStatus.checking,
  AnalysisStatus.completed,
  AnalysisStatus.failed,
];

export class AnalysisCheckService {
  private aiClient: AiCompletionClient | null = null;

  constructor(
    private readonly aiClientFactory: () => AiCompletionClient = createDefaultAiClient,
  ) {}

  private getAiClient(): AiCompletionClient {
    if (!this.aiClient) {
      this.aiClient = this.aiClientFactory();
    }

    return this.aiClient;
  }

  /**
   * Processes up to `batchSize` pending checklist items per call so the client can
   * poll without hitting HTTP timeouts on large checklists.
   */
  async runChecksBatch(
    userId: string,
    analysisId: string,
    options?: { batchSize?: number; restart?: boolean },
  ): Promise<AnalysisCheckProgress> {
    const analysis = await analysisRepository.findByIdForUser(
      analysisId,
      userId,
    );

    if (!analysis) {
      throw new NotFoundError("Analysis not found.");
    }

    const fullChecklistCount =
      await analysisRepository.countChecklistItems(analysisId);

    if (fullChecklistCount === 0) {
      throw new AnalysisRunError(
        "No checklist items found. Run ingestion before checking.",
      );
    }

    const checkLimit = await userSettingsService.getCheckItemLimit(userId);
    const totalCount = resolveCheckTargetCount(fullChecklistCount, checkLimit);

    const completedCount =
      totalCount -
      (await analysisRepository.getPendingChecklistItems(analysisId, checkLimit))
        .length;

    if (
      analysis.status === AnalysisStatus.completed &&
      !options?.restart &&
      completedCount >= totalCount
    ) {
      return {
        done: true,
        status: "completed",
        completedCount: totalCount,
        totalCount,
      };
    }

    if (
      !options?.restart &&
      !CHECKABLE_STATUSES.includes(analysis.status) &&
      analysis.status !== AnalysisStatus.failed
    ) {
      throw new AnalysisRunError(
        `Analysis cannot be checked while status is "${analysis.status}". Run ingestion first.`,
      );
    }

    const documentChunks = await analysisRepository.getChunksForAnalysis(
      analysisId,
    );

    if (documentChunks.length === 0) {
      throw new AnalysisRunError(
        "No document chunks found. Run ingestion before checking.",
      );
    }

    const chunksWithIds: ChunkWithId[] = documentChunks.map((chunk) => ({
      chunkId: chunk.id,
      chunkIndex: chunk.chunkIndex,
      pageNumber: chunk.pageNumber,
      startOffset: chunk.startOffset,
      endOffset: chunk.endOffset,
      content: chunk.content,
      score: 0,
    }));

    try {
      if (options?.restart || analysis.status === AnalysisStatus.failed) {
        await analysisRepository.deleteCheckResultsForAnalysis(analysisId);
        await analysisRepository.updateStatus(
          analysisId,
          AnalysisStatus.checking,
          null,
        );
      } else if (analysis.status === AnalysisStatus.indexing) {
        await analysisRepository.updateStatus(
          analysisId,
          AnalysisStatus.checking,
          null,
        );
      } else if (analysis.status !== AnalysisStatus.checking) {
        await analysisRepository.updateStatus(
          analysisId,
          AnalysisStatus.checking,
          null,
        );
      }

      const pendingItems = await analysisRepository.getPendingChecklistItems(
        analysisId,
        checkLimit,
      );

      if (pendingItems.length === 0) {
        await analysisRepository.updateStatus(
          analysisId,
          AnalysisStatus.completed,
          null,
        );

        return {
          done: true,
          status: "completed",
          completedCount: totalCount,
          totalCount,
        };
      }

      const batchSize = options?.batchSize ?? env.CHECK_BATCH_SIZE;
      const batch = pendingItems.slice(0, batchSize);

      for (const item of batch) {
        try {
          const usedAi = await this.checkSingleItem({
            analysisId,
            checklistItem: item,
            chunksWithIds,
          });

          if (usedAi && env.CHECK_DELAY_MS > 0) {
            await sleep(env.CHECK_DELAY_MS);
          }
        } catch (error) {
          if (error instanceof AiRateLimitError) {
            const remainingAfterPause =
              await analysisRepository.getPendingChecklistItems(
                analysisId,
                checkLimit,
              );

            return {
              done: false,
              status: "checking",
              completedCount: totalCount - remainingAfterPause.length,
              totalCount,
              rateLimited: true,
              retryAfterMs: error.retryAfterMs,
            };
          }

          throw error;
        }
      }

      const remaining = await analysisRepository.getPendingChecklistItems(
        analysisId,
        checkLimit,
      );
      const newCompletedCount = totalCount - remaining.length;

      if (remaining.length === 0) {
        await analysisRepository.updateStatus(
          analysisId,
          AnalysisStatus.completed,
          null,
        );

        return {
          done: true,
          status: "completed",
          completedCount: totalCount,
          totalCount,
        };
      }

      return {
        done: false,
        status: "checking",
        completedCount: newCompletedCount,
        totalCount,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Analysis checking failed unexpectedly.";

      await analysisRepository.updateStatus(
        analysisId,
        AnalysisStatus.failed,
        message,
      );

      throw error;
    }
  }

  /** Runs all pending checks in batches (for scripts only — use batch API in the app). */
  async runChecks(userId: string, analysisId: string) {
    let progress = await this.runChecksBatch(userId, analysisId, {
      restart: true,
    });

    while (!progress.done) {
      progress = await this.runChecksBatch(userId, analysisId);
    }

    const updated = await analysisRepository.findByIdForUser(
      analysisId,
      userId,
    );

    if (!updated) {
      throw new NotFoundError("Analysis not found after checking.");
    }

    const checkItemLimit = await userSettingsService.getCheckItemLimit(userId);
    return toAnalysisDetailView(updated, checkItemLimit);
  }

  /**
   * Runs ingestion then AI checks in one call.
   */
  async processFullPipeline(userId: string, analysisId: string) {
    await analysisService.processIngestion(userId, analysisId);
    return this.runChecks(userId, analysisId);
  }

  /** @returns whether an AI API call was made (for pacing between requests). */
  private async checkSingleItem(params: {
    analysisId: string;
    checklistItem: {
      id: string;
      rowIndex: number;
      requirementCode: string | null;
      description: string;
    };
    chunksWithIds: ChunkWithId[];
  }): Promise<boolean> {
    const { analysisId, checklistItem, chunksWithIds } = params;

    const retrievalQuery = buildChecklistRetrievalQuery({
      requirementCode: checklistItem.requirementCode,
      description: checklistItem.description,
    });

    const retrievedChunks = await chunkRetrievalService.retrieveForChecklistItem(
      retrievalQuery,
      analysisId,
      chunksWithIds,
      {
        topK: env.RAG_TOP_K,
        minScore: env.RAG_MIN_SCORE,
      },
    );

    const model = resolveAiModel();

    const aiRun = await analysisRepository.createAiRun({
      analysisId,
      checklistItemId: checklistItem.id,
      provider: resolvePrismaAiProvider(env.AI_PROVIDER),
      model,
      promptVersion: CHECKLIST_ITEM_PROMPT_VERSION,
      status: AiRunStatus.running,
      requestPayload: {
        retrievalQuery,
        chunkIds: retrievedChunks.map((chunk) => chunk.chunkId),
      },
    });

    try {
      const assessment = await assessChecklistItemWithRag(
        {
          id: checklistItem.id,
          rowIndex: checklistItem.rowIndex,
          requirementCode: checklistItem.requirementCode,
          description: checklistItem.description,
        },
        retrievedChunks,
        this.getAiClient(),
        {
          model,
          promptVersion: CHECKLIST_ITEM_PROMPT_VERSION,
        },
      );

      if (assessment.skippedAi) {
        await analysisRepository.completeAiRun(aiRun.id, {
          status: AiRunStatus.succeeded,
          latencyMs: assessment.latencyMs,
          responsePayload: {
            skippedAi: true,
            result: assessment.normalized,
          },
        });
      } else {
        await analysisRepository.completeAiRun(aiRun.id, {
          status: AiRunStatus.succeeded,
          inputTokens: assessment.inputTokens ?? null,
          outputTokens: assessment.outputTokens ?? null,
          latencyMs: assessment.latencyMs,
          responsePayload: {
            skippedAi: false,
            result: assessment.normalized,
            raw: assessment.rawResponse ?? null,
          },
        });
      }

      await analysisRepository.upsertCheckResult({
        analysisId,
        checklistItemId: checklistItem.id,
        status: mapCheckResultStatus(assessment.normalized.status),
        reasoning: assessment.normalized.reasoning,
        confidence: assessment.normalized.confidence,
        aiRunId: aiRun.id,
        evidence: assessment.normalized.evidence.map((entry) => ({
          pageNumber: entry.pageNumber,
          quote: entry.quote,
          documentChunkId: entry.chunkId,
          startOffset: entry.startOffset,
          endOffset: entry.endOffset,
        })),
      });

      return !assessment.skippedAi;
    } catch (error) {
      if (error instanceof AiRateLimitError) {
        await analysisRepository.completeAiRun(aiRun.id, {
          status: AiRunStatus.failed,
          errorMessage: "Rate limit exceeded; will retry.",
        });

        throw error;
      }

      const message =
        error instanceof Error ? error.message : "AI-beoordeling mislukt.";

      await analysisRepository.completeAiRun(aiRun.id, {
        status: AiRunStatus.failed,
        errorMessage: message,
      });

      await analysisRepository.upsertCheckResult({
        analysisId,
        checklistItemId: checklistItem.id,
        status: CheckResultStatus.undetermined,
        reasoning: `Kon de AI-beoordeling niet afronden: ${message}`,
        confidence: 0,
        aiRunId: aiRun.id,
        evidence: [],
      });

      return true;
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function mapCheckResultStatus(
  status: "satisfied" | "not_satisfied" | "undetermined",
): CheckResultStatus {
  switch (status) {
    case "satisfied":
      return CheckResultStatus.satisfied;
    case "not_satisfied":
      return CheckResultStatus.not_satisfied;
    default:
      return CheckResultStatus.undetermined;
  }
}

export const analysisCheckService = new AnalysisCheckService();
