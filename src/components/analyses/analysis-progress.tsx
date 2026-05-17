import type { AnalysisStatus } from "@/features/analyses/types";
import {
  ANALYSIS_PIPELINE_STEPS,
  ANALYSIS_STATUS_LABELS,
} from "@/features/analyses/status-labels";
import { cn } from "@/lib/utils/cn";

export type AnalysisProgressProps = {
  status: AnalysisStatus;
  className?: string;
};

function stepIndex(status: AnalysisStatus): number {
  if (status === "failed") {
    return ANALYSIS_PIPELINE_STEPS.indexOf("checking");
  }

  const index = ANALYSIS_PIPELINE_STEPS.indexOf(status);
  return index === -1 ? 0 : index;
}

export function AnalysisProgress({ status, className }: AnalysisProgressProps) {
  const activeIndex = stepIndex(status);
  const isFailed = status === "failed";

  return (
    <ol
      className={cn("grid gap-3 sm:grid-cols-5", className)}
      aria-label="Voortgang analyse"
    >
      {ANALYSIS_PIPELINE_STEPS.map((step, index) => {
        const isComplete =
          status === "completed"
            ? true
            : isFailed
              ? index < activeIndex
              : index < activeIndex;
        const isCurrent =
          status === "completed"
            ? step === "completed"
            : isFailed
              ? false
              : index === activeIndex;
        const isUpcoming = !isComplete && !isCurrent;

        return (
          <li
            key={step}
            className={cn(
              "rounded-md border px-3 py-2 text-sm",
              isComplete &&
                "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]",
              isCurrent &&
                !isFailed &&
                "border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info)]",
              isCurrent &&
                isFailed &&
                "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]",
              isUpcoming &&
                "border-border bg-card text-muted-foreground",
            )}
          >
            <span className="block text-xs font-medium uppercase tracking-wide">
              Stap {index + 1}
            </span>
            <span className="font-medium">
              {ANALYSIS_STATUS_LABELS[step]}
              {isFailed && step === "checking" ? " (mislukt)" : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
