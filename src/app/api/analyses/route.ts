import { NextRequest } from "next/server";
import { z } from "zod";

import { requireAuth } from "@/features/auth/require-auth";
import { ValidationError } from "@/lib/errors";
import { jsonError, jsonSuccess } from "@/lib/http/json-response";
import { analysisService } from "@/server/services/analysis-service";
import { uploadedFileService } from "@/server/services/uploaded-file-service";

const createBodySchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

export async function GET() {
  try {
    const session = await requireAuth();
    const analyses = await analysisService.listAnalyses(session.user.id);
    return jsonSuccess(analyses);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const titleValue = formData.get("title");
      const title =
        typeof titleValue === "string" && titleValue.trim().length > 0
          ? titleValue.trim()
          : undefined;

      const pdf = formData.get("pdf");

      if (!(pdf instanceof File)) {
        throw new ValidationError(
          "An annual account PDF is required in multipart uploads.",
        );
      }

      const created = await analysisService.createAnalysis(
        session.user.id,
        title,
      );

      await uploadedFileService.saveAnnualAccountPdf(created.id, pdf);

      const detail = await analysisService.getAnalysis(
        session.user.id,
        created.id,
      );

      return jsonSuccess(detail, 201);
    }

    const body = createBodySchema.parse(await request.json());
    const analysis = await analysisService.createAnalysis(
      session.user.id,
      body.title,
    );

    return jsonSuccess(analysis, 201);
  } catch (error) {
    return jsonError(error);
  }
}
