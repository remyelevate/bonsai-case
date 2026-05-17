import {
  countCheckResultsInScope,
  getChecklistItemsInScope,
  resolveCheckTargetCount,
} from "@/features/analyses/check-item-limit";
import type { AnalysisWithDetail } from "@/server/services/analysis-repository";
import type {
  AnalysisDetailView,
  AnalysisSummaryView,
  CheckResultView,
  ChecklistItemView,
  EvidenceReferenceView,
} from "@/features/analyses/types";

type AnalysisListRow = {
  id: string;
  title: string | null;
  status: AnalysisWithDetail["status"];
  checklistVersion: string | null;
  checklistSourceName: string | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: {
    checklistItems: number;
    checkResults: number;
  };
};

export function toAnalysisSummaryView(
  analysis: AnalysisListRow,
  checkItemLimit?: number,
): AnalysisSummaryView {
  return {
    id: analysis.id,
    title: analysis.title,
    status: analysis.status,
    checklistVersion: analysis.checklistVersion,
    checklistSourceName: analysis.checklistSourceName,
    errorMessage: analysis.errorMessage,
    createdAt: analysis.createdAt.toISOString(),
    updatedAt: analysis.updatedAt.toISOString(),
    checklistItemCount: analysis._count.checklistItems,
    checkTargetCount: resolveCheckTargetCount(
      analysis._count.checklistItems,
      checkItemLimit,
    ),
    checkResultCount: analysis._count.checkResults,
  };
}

export function toAnalysisDetailView(
  analysis: AnalysisWithDetail,
  checkItemLimit?: number,
): AnalysisDetailView {
  const scopedItems = getChecklistItemsInScope(
    analysis.checklistItems,
    checkItemLimit,
  );
  const scopedItemIds = new Set(scopedItems.map((item) => item.id));

  return {
    id: analysis.id,
    title: analysis.title,
    status: analysis.status,
    checklistVersion: analysis.checklistVersion,
    checklistSourceName: analysis.checklistSourceName,
    errorMessage: analysis.errorMessage,
    createdAt: analysis.createdAt.toISOString(),
    updatedAt: analysis.updatedAt.toISOString(),
    checklistItemCount: analysis.checklistItems.length,
    checkTargetCount: resolveCheckTargetCount(
      analysis.checklistItems.length,
      checkItemLimit,
    ),
    checkResultCount: countCheckResultsInScope(
      analysis.checkResults.map((result) => ({
        checklistItemId: result.checklistItemID,
      })),
      scopedItemIds,
    ),
    uploadedFiles: analysis.uploadedFiles.map((file) => ({
      id: file.id,
      type: file.type,
      originalFileName: file.originalFileName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
    })),
    checklistItems: analysis.checklistItems.map(toChecklistItemView),
    checkResults: analysis.checkResults.map(toCheckResultView),
  };
}

function toChecklistItemView(
  item: AnalysisWithDetail["checklistItems"][number],
): ChecklistItemView {
  return {
    id: item.id,
    rowIndex: item.rowIndex,
    requirementCode: item.requirementCode,
    description: item.description,
    companyType: item.companyType,
  };
}

function toCheckResultView(
  result: AnalysisWithDetail["checkResults"][number],
): CheckResultView {
  return {
    id: result.id,
    checklistItemId: result.checklistItemID,
    status: result.status,
    reasoning: result.reasoning,
    confidence: result.confidence,
    evidence: result.evidenceReferences.map(toEvidenceView),
  };
}

function toEvidenceView(
  evidence: AnalysisWithDetail["checkResults"][number]["evidenceReferences"][number],
): EvidenceReferenceView {
  return {
    id: evidence.id,
    pageNumber: evidence.pageNumber,
    quote: evidence.quote,
    documentChunkId: evidence.documentChunkID,
    startOffset: evidence.startOffset ?? undefined,
    endOffset: evidence.endOffset ?? undefined,
  };
}
