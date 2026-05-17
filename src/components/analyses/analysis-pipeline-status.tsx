"use client";

import { AnalysisCheckRunner } from "@/components/analyses/analysis-check-runner";
import { AnalysisProgress } from "@/components/analyses/analysis-progress";
import { getProgressDisplayStatus } from "@/features/analyses/needs-check-run";
import type { AnalysisStatus } from "@/features/analyses/types";

export type AnalysisPipelineStatusProps = {
  analysisId: string;
  status: AnalysisStatus;
  checkTargetCount: number;
  checkResultCount: number;
  autostart?: boolean;
};

export function AnalysisPipelineStatus({
  analysisId,
  status,
  checkTargetCount,
  checkResultCount,
  autostart = false,
}: AnalysisPipelineStatusProps) {
  const displayStatus = getProgressDisplayStatus(
    status,
    checkTargetCount,
    checkResultCount,
    autostart,
  );

  return (
    <>
      <AnalysisProgress status={displayStatus} />
      <AnalysisCheckRunner
        analysisId={analysisId}
        status={status}
        checkTargetCount={checkTargetCount}
        checkResultCount={checkResultCount}
        autostart={autostart}
      />
    </>
  );
}
