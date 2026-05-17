"use client";

import { StatusBadge } from "@/components/ui/status-badge";
import { getProgressDisplayStatus } from "@/features/analyses/needs-check-run";
import type { AnalysisStatus } from "@/features/analyses/types";

export type AnalysisStatusBadgeProps = {
  status: AnalysisStatus;
  checkTargetCount: number;
  checkResultCount: number;
  autostart?: boolean;
};

export function AnalysisStatusBadge({
  status,
  checkTargetCount,
  checkResultCount,
  autostart = false,
}: AnalysisStatusBadgeProps) {
  const displayStatus = getProgressDisplayStatus(
    status,
    checkTargetCount,
    checkResultCount,
    autostart,
  );

  return <StatusBadge kind="analysis" status={displayStatus} />;
}
