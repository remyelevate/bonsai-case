import { NextRequest } from "next/server";

import { requireAuth } from "@/features/auth/require-auth";
import { jsonError, jsonSuccess } from "@/lib/http/json-response";
import { analysisCheckService } from "@/server/services/analysis-check-service";

type RouteContext = {
  params: Promise<{ analysisId: string }>;
};

/** Runs ingestion followed by AI checks. */
export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const session = await requireAuth();
    const { analysisId } = await context.params;
    const analysis = await analysisCheckService.processFullPipeline(
      session.user.id,
      analysisId,
    );
    return jsonSuccess(analysis);
  } catch (error) {
    return jsonError(error);
  }
}
