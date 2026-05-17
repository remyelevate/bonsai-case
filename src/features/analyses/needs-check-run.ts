import type { AnalysisStatus } from "@/features/analyses/types";

export function needsCheckRun(
  status: AnalysisStatus,
  checkTargetCount: number,
  checkResultCount: number,
  autostart: boolean,
): boolean {
  if (checkTargetCount === 0) {
    return false;
  }

  if (checkResultCount >= checkTargetCount) {
    return false;
  }

  if (status === "checking") {
    return true;
  }

  if (autostart && status === "indexing") {
    return true;
  }

  return false;
}

/** Progress UI status while checks are in flight (server may still say indexing). */
export function getProgressDisplayStatus(
  status: AnalysisStatus,
  checkTargetCount: number,
  checkResultCount: number,
  autostart: boolean,
): AnalysisStatus {
  if (needsCheckRun(status, checkTargetCount, checkResultCount, autostart)) {
    return "checking";
  }

  return status;
}
