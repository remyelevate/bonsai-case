import { NextRequest } from "next/server";

import { requireAuth } from "@/features/auth/require-auth";
import { jsonError, jsonSuccess } from "@/lib/http/json-response";
import { analysisService } from "@/server/services/analysis-service";

type RouteContext = {
  params: Promise<{ analysisId: string }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const session = await requireAuth();
    const { analysisId } = await context.params;
    const analysis = await analysisService.processIngestion(
      session.user.id,
      analysisId,
    );
    return jsonSuccess(analysis);
  } catch (error) {
    return jsonError(error);
  }
}
