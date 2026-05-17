import { NextRequest } from "next/server";

import { requireAuth } from "@/features/auth/require-auth";
import { jsonError, jsonSuccess } from "@/lib/http/json-response";
import { analysisCheckService } from "@/server/services/analysis-check-service";

/** One batch of OpenAI checklist assessments per request (see CHECK_BATCH_SIZE). */
export const maxDuration = 300;

type RouteContext = {
  params: Promise<{ analysisId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await requireAuth();
    const { analysisId } = await context.params;

    let restart = false;
    try {
      const body = (await request.json()) as { restart?: boolean };
      restart = body.restart === true;
    } catch {
      // Empty body is fine.
    }

    const progress = await analysisCheckService.runChecksBatch(
      session.user.id,
      analysisId,
      { restart },
    );

    return jsonSuccess(progress);
  } catch (error) {
    return jsonError(error);
  }
}
