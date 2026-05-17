import { NextRequest } from "next/server";

import { requireAuth } from "@/features/auth/require-auth";
import { jsonError, jsonSuccess } from "@/lib/http/json-response";
import { ValidationError } from "@/lib/errors";
import { analysisService } from "@/server/services/analysis-service";

type RouteContext = {
  params: Promise<{ analysisId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await requireAuth();
    const { analysisId } = await context.params;
    const formData = await request.formData();

    const pdf = formData.get("pdf");

    if (!(pdf instanceof File)) {
      throw new ValidationError("An annual account PDF file is required.");
    }

    const analysis = await analysisService.uploadPdf(
      session.user.id,
      analysisId,
      pdf,
    );

    return jsonSuccess(analysis);
  } catch (error) {
    return jsonError(error);
  }
}
