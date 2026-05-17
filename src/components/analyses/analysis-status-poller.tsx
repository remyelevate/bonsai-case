"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import type { AnalysisStatus } from "@/features/analyses/types";
import { isAnalysisInProgress } from "@/features/analyses/status-labels";
import { getAnalysisAction } from "@/server/actions/analyses";

export type AnalysisStatusPollerProps = {
  analysisId: string;
  status: AnalysisStatus;
};

export function AnalysisStatusPoller({
  analysisId,
  status,
}: AnalysisStatusPollerProps) {
  const router = useRouter();

  useEffect(() => {
    if (!isAnalysisInProgress(status)) {
      return;
    }

    // Checking is driven by AnalysisCheckRunner (batch API + progress UI).
    // Polling here only duplicates server work and triggers extra RSC refreshes.
    if (status === "checking") {
      return;
    }

    const interval = window.setInterval(async () => {
      const result = await getAnalysisAction(analysisId);
      if (!result.success) {
        return;
      }

      if (!isAnalysisInProgress(result.data.status)) {
        router.refresh();
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [analysisId, status, router]);

  return null;
}
