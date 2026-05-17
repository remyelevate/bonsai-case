import type {
  AnalysisStatus,
  CheckResultStatus,
} from "@/features/analyses/types";
import {
  ANALYSIS_STATUS_LABELS,
  CHECK_RESULT_STATUS_LABELS,
} from "@/features/analyses/status-labels";

import { Badge, type BadgeVariant } from "@/components/ui/badge";

type StatusBadgeProps =
  | { kind: "analysis"; status: AnalysisStatus }
  | { kind: "checkResult"; status: CheckResultStatus };

const analysisVariant: Record<AnalysisStatus, BadgeVariant> = {
  pending: "neutral",
  parsing: "info",
  indexing: "info",
  checking: "info",
  completed: "success",
  failed: "error",
};

const checkResultVariant: Record<CheckResultStatus, BadgeVariant> = {
  satisfied: "success",
  not_satisfied: "error",
  undetermined: "warning",
};

export function StatusBadge(props: StatusBadgeProps) {
  if (props.kind === "analysis") {
    return (
      <Badge variant={analysisVariant[props.status]}>
        {ANALYSIS_STATUS_LABELS[props.status]}
      </Badge>
    );
  }

  return (
    <Badge variant={checkResultVariant[props.status]}>
      {CHECK_RESULT_STATUS_LABELS[props.status]}
    </Badge>
  );
}
