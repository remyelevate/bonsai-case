import { AnalysisStatus, UploadedFileType } from "@/generated/prisma/enums";
import { parsePdfPages } from "@/features/documents/parse-pdf";
import { chunkPageText } from "@/features/rag/chunk-page-text";
import {
  AnalysisRunError,
  NotFoundError,
  ParsingError,
} from "@/lib/errors";
import type { FileStorage } from "@/lib/storage/types";
import { fileStorage } from "@/lib/storage/local-file-storage";
import {
  analysisRepository,
  type AnalysisWithDetail,
} from "@/server/services/analysis-repository";
import {
  toAnalysisDetailView,
  toAnalysisSummaryView,
} from "@/server/services/analysis-mapper";
import { chunkEmbeddingService } from "@/server/services/chunk-embedding-service";
import { checklistService } from "@/server/services/checklist-service";
import {
  uploadedFileService,
  type UploadPdfInput,
} from "@/server/services/uploaded-file-service";
import { userSettingsService } from "@/server/services/user-settings-service";

export class AnalysisService {
  constructor(private readonly storage: FileStorage = fileStorage) {}

  async createAnalysis(userId: string, title?: string) {
    const checklistRef = checklistService.getDefaultReference();
    const analysis = await analysisRepository.createForUser(userId, {
      title,
      checklistVersion: checklistRef.version,
      checklistSourceName: checklistRef.sourceName,
    });

    const checkItemLimit = await userSettingsService.getCheckItemLimit(userId);

    return toAnalysisSummaryView(
      {
        ...analysis,
        _count: { checklistItems: 0, checkResults: 0 },
      },
      checkItemLimit,
    );
  }

  async uploadPdf(userId: string, analysisId: string, file: UploadPdfInput) {
    await this.requireAnalysis(userId, analysisId);
    await uploadedFileService.saveAnnualAccountPdf(analysisId, file);

    const analysis = await analysisRepository.findByIdForUser(
      analysisId,
      userId,
    );

    if (!analysis) {
      throw new NotFoundError("Analysis not found.");
    }

    const checkItemLimit = await userSettingsService.getCheckItemLimit(userId);
    return toAnalysisDetailView(analysis, checkItemLimit);
  }

  async getAnalysis(userId: string, analysisId: string) {
    const analysis = await this.requireAnalysis(userId, analysisId);
    const checkItemLimit = await userSettingsService.getCheckItemLimit(userId);
    return toAnalysisDetailView(analysis, checkItemLimit);
  }

  async listAnalyses(userId: string) {
    const [analyses, checkItemLimit] = await Promise.all([
      analysisRepository.listForUser(userId),
      userSettingsService.getCheckItemLimit(userId),
    ]);
    return analyses.map((analysis) =>
      toAnalysisSummaryView(analysis, checkItemLimit),
    );
  }

  /**
   * Runs deterministic ingestion: built-in SRA checklist → i+d filter → PDF pages → chunks.
   */
  async processIngestion(userId: string, analysisId: string) {
    const analysis = await this.requireAnalysis(userId, analysisId);

    if (
      analysis.status !== AnalysisStatus.pending &&
      analysis.status !== AnalysisStatus.failed
    ) {
      throw new AnalysisRunError(
        `Analysis cannot be processed while status is "${analysis.status}".`,
      );
    }

    const pdfFile = analysis.uploadedFiles.find(
      (file) => file.type === UploadedFileType.annual_account_pdf,
    );

    if (!pdfFile) {
      throw new AnalysisRunError(
        "Upload an annual account PDF before processing.",
      );
    }

    try {
      await analysisRepository.updateStatus(
        analysisId,
        AnalysisStatus.parsing,
        null,
      );

      await analysisRepository.deleteChecklistItems(analysisId);
      await analysisRepository.deleteDocumentDataForAnalysis(analysisId);

      const { buffer: checklistBuffer } =
        await checklistService.loadDefaultSraChecklist();
      const parsedRows = checklistService.parseSraChecklist(checklistBuffer);
      const filteredRows = checklistService.filterForCompanyType(parsedRows);

      if (filteredRows.length === 0) {
        throw new ParsingError(
          'No checklist rows matched company type "i+d".',
        );
      }

      await analysisRepository.createChecklistItems(
        analysisId,
        filteredRows.map((row) => ({
          rowIndex: row.rowIndex,
          requirementCode: row.requirementCode,
          description: row.description,
          companyType: row.companyType,
          rawRowData: row.rawRowData,
        })),
      );

      const pdfBuffer = await this.storage.read(pdfFile.storageKey);
      const pdfPages = await parsePdfPages(pdfBuffer);

      if (pdfPages.length === 0) {
        throw new ParsingError("No text could be extracted from the PDF.");
      }

      const storedPages = await analysisRepository.createDocumentPages(
        pdfFile.id,
        pdfPages,
      );

      await analysisRepository.updateStatus(
        analysisId,
        AnalysisStatus.indexing,
        null,
      );

      for (const page of storedPages) {
        const chunks = chunkPageText(page.pageNumber, page.content);

        if (chunks.length === 0) {
          continue;
        }

        await analysisRepository.createDocumentChunks(page.id, chunks);
      }

      await chunkEmbeddingService.embedAnalysisChunks(analysisId);

      const updated = await analysisRepository.findByIdForUser(
        analysisId,
        userId,
      );

      if (!updated) {
        throw new NotFoundError("Analysis not found after processing.");
      }

      const checkItemLimit =
        await userSettingsService.getCheckItemLimit(userId);
      return toAnalysisDetailView(updated, checkItemLimit);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Analysis ingestion failed unexpectedly.";

      await analysisRepository.updateStatus(
        analysisId,
        AnalysisStatus.failed,
        message,
      );

      throw error;
    }
  }

  private async requireAnalysis(
    userId: string,
    analysisId: string,
  ): Promise<AnalysisWithDetail> {
    const analysis = await analysisRepository.findByIdForUser(
      analysisId,
      userId,
    );

    if (!analysis) {
      throw new NotFoundError("Analysis not found.");
    }

    return analysis;
  }
}

export const analysisService = new AnalysisService();
