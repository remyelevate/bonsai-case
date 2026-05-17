"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AnalysisProgress } from "@/components/analyses/analysis-progress";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { FileUpload } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import type {
  AnalysisDetailView,
  AnalysisStatus,
} from "@/features/analyses/types";
import type { ActionResult } from "@/lib/http/action-result";
import {
  createAnalysisAction,
  processAnalysisAction,
} from "@/server/actions/analyses";

async function uploadAnalysisPdfViaApi(
  analysisId: string,
  pdfFile: File,
): Promise<ActionResult<AnalysisDetailView>> {
  const uploadFormData = new FormData();
  uploadFormData.set("pdf", pdfFile);

  const response = await fetch(`/api/analyses/${analysisId}/upload`, {
    method: "POST",
    body: uploadFormData,
  });

  const payload = (await response.json()) as
    | { data: AnalysisDetailView }
    | { error: string; code?: string };

  if (!response.ok) {
    return {
      success: false,
      error: "error" in payload ? payload.error : "Upload mislukt.",
      code: "code" in payload ? payload.code : undefined,
    };
  }

  return { success: true, data: payload.data };
}

type PipelineStep =
  | "idle"
  | "creating"
  | "uploading"
  | "processing";

const stepStatus: Record<PipelineStep, AnalysisStatus> = {
  idle: "pending",
  creating: "pending",
  uploading: "pending",
  processing: "parsing",
};

export function NewAnalysisForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<PipelineStep>("idle");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const isBusy = step !== "idle";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Jaarrekening uploaden</CardTitle>
        <CardDescription>
          Upload de jaarrekening-PDF. Checklistitems worden geladen uit de
          ingebouwde SRA-referentie (alleen bedrijfstype i+d).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {step !== "idle" ? (
          <AnalysisProgress status={stepStatus[step]} />
        ) : null}

        {error ? <ErrorState message={error} /> : null}

        <form
          className="space-y-6"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);

            if (!pdfFile) {
              setError("Een jaarrekening-PDF is verplicht.");
              return;
            }

            const formData = new FormData(event.currentTarget);
            const title = String(formData.get("title") ?? "").trim();

            setStep("creating");
            const createResult = await createAnalysisAction(
              title ? { title } : {},
            );

            if (!createResult.success) {
              setError(createResult.error);
              setStep("idle");
              return;
            }

            const analysisId = createResult.data.id;

            setStep("uploading");
            const uploadResult = await uploadAnalysisPdfViaApi(
              analysisId,
              pdfFile,
            );

            if (!uploadResult.success) {
              setError(uploadResult.error);
              setStep("idle");
              return;
            }

            setStep("processing");
            const processResult = await processAnalysisAction(analysisId);

            if (!processResult.success) {
              setError(processResult.error);
              setStep("idle");
              return;
            }

            router.push(`/analyses/${analysisId}?autostart=1`);
          }}
        >
          <Input
            label="Titel (optioneel)"
            name="title"
            placeholder="bijv. Acme BV 2024 jaarrekening"
            disabled={isBusy}
          />

          <FileUpload
            label="Jaarrekening-PDF"
            name="pdf"
            accept="application/pdf,.pdf"
            hint="Alleen PDF-formaat"
            required
            disabled={isBusy}
            onFileChange={setPdfFile}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" isLoading={isBusy} disabled={isBusy}>
              {step === "creating"
                ? "Analyse aanmaken…"
                : step === "uploading"
                  ? "PDF uploaden…"
                  : step === "processing"
                    ? "Verwerken en indexeren…"
                    : "Analyse starten"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
