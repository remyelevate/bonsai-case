export type AnalysisStatus =
  | "pending"
  | "parsing"
  | "indexing"
  | "checking"
  | "completed"
  | "failed";

export type CheckResultStatus =
  | "satisfied"
  | "not_satisfied"
  | "undetermined";

export type EvidenceReferenceView = {
  id: string;
  pageNumber: number;
  quote: string;
  documentChunkId: string;
  startOffset?: number;
  endOffset?: number;
};

export type CheckResultView = {
  id: string;
  checklistItemId: string;
  status: CheckResultStatus;
  reasoning: string;
  confidence: number;
  evidence: EvidenceReferenceView[];
};

export type ChecklistItemView = {
  id: string;
  rowIndex: number;
  requirementCode: string | null;
  description: string;
  companyType: string;
};

export type AnalysisSummaryView = {
  id: string;
  title: string | null;
  status: AnalysisStatus;
  checklistVersion: string | null;
  checklistSourceName: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  checklistItemCount: number;
  /** Items that will be checked (respects the user check-item limit when set). */
  checkTargetCount: number;
  checkResultCount: number;
};

export type AnalysisDetailView = AnalysisSummaryView & {
  uploadedFiles: {
    id: string;
    type: string;
    originalFileName: string;
    mimeType: string;
    sizeBytes: number;
  }[];
  checklistItems: ChecklistItemView[];
  checkResults: CheckResultView[];
};
