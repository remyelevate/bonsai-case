import type {
  AnalysisStatus,
  CheckResultStatus,
} from "@/features/analyses/types";

export const ANALYSIS_STATUS_LABELS: Record<AnalysisStatus, string> = {
  pending: "In afwachting",
  parsing: "Verwerken",
  indexing: "Indexeren",
  checking: "Controleren",
  completed: "Voltooid",
  failed: "Mislukt",
};

export const CHECK_RESULT_STATUS_LABELS: Record<CheckResultStatus, string> = {
  satisfied: "Voldaan",
  not_satisfied: "Niet voldaan",
  undetermined: "Onbepaald",
};

export const ANALYSIS_PIPELINE_STEPS: AnalysisStatus[] = [
  "pending",
  "parsing",
  "indexing",
  "checking",
  "completed",
];

export function isAnalysisInProgress(status: AnalysisStatus): boolean {
  return (
    status === "pending" ||
    status === "parsing" ||
    status === "indexing" ||
    status === "checking"
  );
}
