import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AnalysisPipelineStatus } from "@/components/analyses/analysis-pipeline-status";
import { ChecklistReference } from "@/components/analyses/checklist-reference";
import { AnalysisResultsTable } from "@/components/analyses/analysis-results-table";
import { AnalysisStatusBadge } from "@/components/analyses/analysis-status-badge";
import { AnalysisStatusPoller } from "@/components/analyses/analysis-status-poller";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/page-header";
import { isAnalysisInProgress } from "@/features/analyses/status-labels";
import { ErrorCode } from "@/lib/errors";
import { getAnalysisAction } from "@/server/actions/analyses";

export const metadata: Metadata = {
  title: "Analyse | Bonsai Case",
};

type AnalysisDetailPageProps = {
  params: Promise<{ analysisId: string }>;
  searchParams: Promise<{ autostart?: string }>;
};

export default async function AnalysisDetailPage({
  params,
  searchParams,
}: AnalysisDetailPageProps) {
  const { analysisId } = await params;
  const { autostart } = await searchParams;
  const result = await getAnalysisAction(analysisId);

  if (!result.success) {
    if (result.code === ErrorCode.NOT_FOUND) {
      notFound();
    }

    return <ErrorState message={result.error} />;
  }

  const analysis = result.data;
  const title =
    analysis.title ?? `Analyse ${analysis.id.slice(0, 8)}`;
  const inProgress = isAnalysisInProgress(analysis.status);

  return (
    <div className="space-y-8">
      <AnalysisStatusPoller
        analysisId={analysis.id}
        status={analysis.status}
      />

      <PageHeader
        title={title}
        description="Checklistresultaten met onderbouwing, betrouwbaarheidsscores en bewijs uit de jaarrekening."
        actions={
          <Link href="/dashboard">
            <Button variant="secondary">Terug naar dashboard</Button>
          </Link>
        }
      />

      {analysis.checklistVersion ? (
        <ChecklistReference
          version={analysis.checklistVersion}
          sourceName={analysis.checklistSourceName}
        />
      ) : null}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Analysestatus</CardTitle>
            <CardDescription>
              {inProgress
                ? "Deze analyse loopt nog. De pagina vernieuwt automatisch."
                : "Bekijk hieronder de voltooide checklistbeoordelingen."}
            </CardDescription>
          </div>
          <AnalysisStatusBadge
            status={analysis.status}
            checkTargetCount={analysis.checkTargetCount}
            checkResultCount={analysis.checkResultCount}
            autostart={autostart === "1"}
          />
        </CardHeader>
        <CardContent className="space-y-6">
          <AnalysisPipelineStatus
            analysisId={analysis.id}
            status={analysis.status}
            checkTargetCount={analysis.checkTargetCount}
            checkResultCount={analysis.checkResultCount}
            autostart={autostart === "1"}
          />
          {analysis.errorMessage ? (
            <ErrorState
              title="Analyse mislukt"
              message={analysis.errorMessage}
            />
          ) : null}
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Checklistitems</dt>
              <dd className="font-medium">
                {analysis.checkTargetCount < analysis.checklistItemCount
                  ? `${analysis.checkTargetCount} van ${analysis.checklistItemCount} (limiet)`
                  : analysis.checklistItemCount}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Resultaten</dt>
              <dd className="font-medium">
                {analysis.checkResultCount}
                {analysis.checkTargetCount < analysis.checklistItemCount
                  ? ` / ${analysis.checkTargetCount}`
                  : null}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Geüploade bestanden</dt>
              <dd className="font-medium">{analysis.uploadedFiles.length}</dd>
            </div>
          </dl>
          {analysis.uploadedFiles.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {analysis.uploadedFiles.map((file) => (
                <li
                  key={file.id}
                  className="rounded-md border border-border bg-muted/30 px-3 py-2"
                >
                  <span className="font-medium">{file.originalFileName}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {(file.sizeBytes / 1024).toFixed(0)} KB
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      {analysis.checklistItems.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">
            Checklistresultaten
          </h2>
          <AnalysisResultsTable
            checklistItems={analysis.checklistItems}
            checkResults={analysis.checkResults}
          />
        </section>
      ) : inProgress ? null : (
        <ErrorState
          title="Geen checklistitems"
          message="Er zijn geen checklistitems gevonden voor deze analyse."
        />
      )}
    </div>
  );
}
