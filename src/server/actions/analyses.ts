"use server";

import { z } from "zod";

import { requireAuth } from "@/features/auth/require-auth";
import {
  actionFailure,
  actionSuccess,
  type ActionResult,
} from "@/lib/http/action-result";
import type { AnalysisCheckProgress } from "@/features/analyses/check-progress";
import type {
  AnalysisDetailView,
  AnalysisSummaryView,
} from "@/features/analyses/types";
import { analysisCheckService } from "@/server/services/analysis-check-service";
import { analysisService } from "@/server/services/analysis-service";

const createAnalysisSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

export async function createAnalysisAction(
  input: z.infer<typeof createAnalysisSchema>,
): Promise<ActionResult<AnalysisSummaryView>> {
  try {
    const session = await requireAuth();
    const parsed = createAnalysisSchema.parse(input);
    const analysis = await analysisService.createAnalysis(
      session.user.id,
      parsed.title,
    );
    return actionSuccess(analysis);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function uploadAnalysisPdfAction(
  analysisId: string,
  formData: FormData,
): Promise<ActionResult<AnalysisDetailView>> {
  try {
    const session = await requireAuth();

    const pdf = formData.get("pdf");

    if (!(pdf instanceof File)) {
      throw new Error("An annual account PDF file is required.");
    }

    const analysis = await analysisService.uploadPdf(
      session.user.id,
      analysisId,
      pdf,
    );

    return actionSuccess(analysis);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function processAnalysisAction(
  analysisId: string,
): Promise<ActionResult<AnalysisDetailView>> {
  try {
    const session = await requireAuth();
    const analysis = await analysisService.processIngestion(
      session.user.id,
      analysisId,
    );
    return actionSuccess(analysis);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function getAnalysisAction(
  analysisId: string,
): Promise<ActionResult<AnalysisDetailView>> {
  try {
    const session = await requireAuth();
    const analysis = await analysisService.getAnalysis(
      session.user.id,
      analysisId,
    );
    return actionSuccess(analysis);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function runAnalysisChecksAction(
  analysisId: string,
): Promise<ActionResult<AnalysisCheckProgress>> {
  try {
    const session = await requireAuth();
    const progress = await analysisCheckService.runChecksBatch(
      session.user.id,
      analysisId,
    );
    return actionSuccess(progress);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function runFullAnalysisPipelineAction(
  analysisId: string,
): Promise<ActionResult<AnalysisDetailView>> {
  try {
    const session = await requireAuth();
    const analysis = await analysisCheckService.processFullPipeline(
      session.user.id,
      analysisId,
    );
    return actionSuccess(analysis);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function listAnalysesAction(): Promise<
  ActionResult<AnalysisSummaryView[]>
> {
  try {
    const session = await requireAuth();
    const analyses = await analysisService.listAnalyses(session.user.id);
    return actionSuccess(analyses);
  } catch (error) {
    return actionFailure(error);
  }
}
