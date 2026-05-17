import type { Prisma } from "@/generated/prisma/client";
import {
  AiProvider,
  AiRunStatus,
  AnalysisStatus,
  CheckResultStatus,
  UploadedFileType,
} from "@/generated/prisma/enums";
import { formatPgVector } from "@/features/rag/format-pgvector";
import { prisma } from "@/lib/db/prisma";

export type SimilarChunkRow = {
  id: string;
  chunk_index: number;
  page_number: number;
  start_offset: number | null;
  end_offset: number | null;
  content: string;
  score: number;
};

const analysisDetailInclude = {
  uploadedFiles: true,
  checklistItems: {
    orderBy: { rowIndex: "asc" as const },
  },
  checkResults: {
    orderBy: { createdAt: "asc" as const },
    include: {
      evidenceReferences: true,
      checklistItem: true,
    },
  },
} satisfies Prisma.AnalysisInclude;

export type AnalysisWithDetail = Prisma.AnalysisGetPayload<{
  include: typeof analysisDetailInclude;
}>;

export class AnalysisRepository {
  async createForUser(
    userId: string,
    data?: {
      title?: string;
      checklistVersion?: string;
      checklistSourceName?: string;
    },
  ) {
    return prisma.analysis.create({
      data: {
        userID: userId,
        title: data?.title ?? null,
        checklistVersion: data?.checklistVersion ?? null,
        checklistSourceName: data?.checklistSourceName ?? null,
        status: AnalysisStatus.pending,
      },
    });
  }

  async findByIdForUser(analysisId: string, userId: string) {
    return prisma.analysis.findFirst({
      where: { id: analysisId, userID: userId },
      include: analysisDetailInclude,
    });
  }

  async listForUser(userId: string) {
    return prisma.analysis.findMany({
      where: { userID: userId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            checklistItems: true,
            checkResults: true,
          },
        },
      },
    });
  }

  async updateStatus(
    analysisId: string,
    status: AnalysisStatus,
    errorMessage?: string | null,
  ) {
    return prisma.analysis.update({
      where: { id: analysisId },
      data: {
        status,
        errorMessage: errorMessage ?? null,
      },
    });
  }

  async createUploadedFile(
    analysisId: string,
    data: {
      type: UploadedFileType;
      storageKey: string;
      originalFileName: string;
      mimeType: string;
      sizeBytes: number;
      checksum: string | null;
    },
  ) {
    return prisma.uploadedFile.create({
      data: {
        analysisID: analysisId,
        ...data,
      },
    });
  }

  async deleteUploadedFile(uploadedFileId: string) {
    return prisma.uploadedFile.delete({
      where: { id: uploadedFileId },
    });
  }

  async getUploadedFiles(analysisId: string) {
    return prisma.uploadedFile.findMany({
      where: { analysisID: analysisId },
    });
  }

  async createChecklistItems(
    analysisId: string,
    items: {
      rowIndex: number;
      requirementCode: string | null;
      description: string;
      companyType: string;
      rawRowData: Prisma.InputJsonValue;
    }[],
  ) {
    if (items.length === 0) {
      return [];
    }

    await prisma.checklistItem.createMany({
      data: items.map((item) => ({
        analysisID: analysisId,
        rowIndex: item.rowIndex,
        requirementCode: item.requirementCode,
        description: item.description,
        companyType: item.companyType,
        rawRowData: item.rawRowData,
      })),
    });

    return prisma.checklistItem.findMany({
      where: { analysisID: analysisId },
      orderBy: { rowIndex: "asc" },
    });
  }

  async createDocumentPages(
    uploadedFileId: string,
    pages: { pageNumber: number; content: string }[],
  ) {
    if (pages.length === 0) {
      return [];
    }

    await prisma.documentPage.createMany({
      data: pages.map((page) => ({
        uploadedFileID: uploadedFileId,
        pageNumber: page.pageNumber,
        content: page.content,
      })),
    });

    return prisma.documentPage.findMany({
      where: { uploadedFileID: uploadedFileId },
      orderBy: { pageNumber: "asc" },
    });
  }

  async createDocumentChunks(
    documentPageId: string,
    chunks: {
      chunkIndex: number;
      pageNumber: number;
      startOffset: number | null;
      endOffset: number | null;
      content: string;
    }[],
  ) {
    if (chunks.length === 0) {
      return [];
    }

    await prisma.documentChunk.createMany({
      data: chunks.map((chunk) => ({
        documentPageID: documentPageId,
        chunkIndex: chunk.chunkIndex,
        pageNumber: chunk.pageNumber,
        startOffset: chunk.startOffset,
        endOffset: chunk.endOffset,
        content: chunk.content,
      })),
    });

    return prisma.documentChunk.findMany({
      where: { documentPageID: documentPageId },
      orderBy: { chunkIndex: "asc" },
    });
  }

  async getChunksForAnalysis(analysisId: string) {
    return prisma.documentChunk.findMany({
      where: {
        documentPage: {
          uploadedFile: {
            analysisID: analysisId,
          },
        },
      },
      orderBy: [{ pageNumber: "asc" }, { chunkIndex: "asc" }],
    });
  }

  async countEmbeddedChunksForAnalysis(analysisId: string): Promise<number> {
    const rows = await prisma.$queryRaw<[{ count: number }]>`
      SELECT COUNT(*)::int AS count
      FROM document_chunk dc
      INNER JOIN document_page dp ON dc.document_page_id = dp.id
      INNER JOIN uploaded_file uf ON dp.uploaded_file_id = uf.id
      WHERE uf.analysis_id = ${analysisId}
        AND dc.embedding IS NOT NULL
    `;

    return rows[0]?.count ?? 0;
  }

  async updateChunkEmbeddings(
    updates: { id: string; embedding: number[] }[],
  ): Promise<void> {
    if (updates.length === 0) {
      return;
    }

    for (const update of updates) {
      const vector = formatPgVector(update.embedding);

      await prisma.$executeRaw`
        UPDATE document_chunk
        SET embedding = ${vector}::vector
        WHERE id = ${update.id}
      `;
    }
  }

  async searchSimilarChunks(
    analysisId: string,
    queryEmbedding: number[],
    topK: number,
  ): Promise<SimilarChunkRow[]> {
    const vector = formatPgVector(queryEmbedding);

    return prisma.$queryRaw<SimilarChunkRow[]>`
      SELECT
        dc.id,
        dc.chunk_index,
        dc.page_number,
        dc.start_offset,
        dc.end_offset,
        dc.content,
        (1 - (dc.embedding <=> ${vector}::vector))::float8 AS score
      FROM document_chunk dc
      INNER JOIN document_page dp ON dc.document_page_id = dp.id
      INNER JOIN uploaded_file uf ON dp.uploaded_file_id = uf.id
      WHERE uf.analysis_id = ${analysisId}
        AND dc.embedding IS NOT NULL
      ORDER BY dc.embedding <=> ${vector}::vector
      LIMIT ${topK}
    `;
  }

  async deleteChecklistItems(analysisId: string) {
    return prisma.checklistItem.deleteMany({
      where: { analysisID: analysisId },
    });
  }

  async getChecklistItems(analysisId: string) {
    return prisma.checklistItem.findMany({
      where: { analysisID: analysisId },
      orderBy: { rowIndex: "asc" },
    });
  }

  async getPendingChecklistItems(analysisId: string, limit?: number) {
    const scopeFilter = limit
      ? {
          id: {
            in: await this.getChecklistItemIdsInScope(analysisId, limit),
          },
        }
      : {};

    return prisma.checklistItem.findMany({
      where: {
        analysisID: analysisId,
        checkResults: { none: {} },
        ...scopeFilter,
      },
      orderBy: { rowIndex: "asc" },
    });
  }

  async getChecklistItemIdsInScope(analysisId: string, limit: number) {
    const items = await prisma.checklistItem.findMany({
      where: { analysisID: analysisId },
      orderBy: { rowIndex: "asc" },
      take: limit,
      select: { id: true },
    });

    return items.map((item) => item.id);
  }

  async countChecklistItems(analysisId: string) {
    return prisma.checklistItem.count({
      where: { analysisID: analysisId },
    });
  }

  async deleteCheckResultsForAnalysis(analysisId: string) {
    return prisma.checkResult.deleteMany({
      where: { analysisID: analysisId },
    });
  }

  async createAiRun(data: {
    analysisId: string;
    checklistItemId: string;
    provider: AiProvider;
    model: string;
    promptVersion: string;
    status: AiRunStatus;
    requestPayload?: Prisma.InputJsonValue;
  }) {
    return prisma.aiRun.create({
      data: {
        analysisID: data.analysisId,
        checklistItemID: data.checklistItemId,
        provider: data.provider,
        model: data.model,
        promptVersion: data.promptVersion,
        status: data.status,
        requestPayload: data.requestPayload,
      },
    });
  }

  async completeAiRun(
    aiRunId: string,
    data: {
      status: AiRunStatus;
      inputTokens?: number | null;
      outputTokens?: number | null;
      latencyMs?: number | null;
      errorMessage?: string | null;
      responsePayload?: Prisma.InputJsonValue;
    },
  ) {
    return prisma.aiRun.update({
      where: { id: aiRunId },
      data: {
        status: data.status,
        inputTokens: data.inputTokens ?? null,
        outputTokens: data.outputTokens ?? null,
        latencyMs: data.latencyMs ?? null,
        errorMessage: data.errorMessage ?? null,
        responsePayload: data.responsePayload,
        completedAt: new Date(),
      },
    });
  }

  async upsertCheckResult(data: {
    analysisId: string;
    checklistItemId: string;
    status: CheckResultStatus;
    reasoning: string;
    confidence: number;
    aiRunId: string | null;
    evidence: {
      pageNumber: number;
      quote: string;
      documentChunkId: string;
      startOffset: number | null;
      endOffset: number | null;
    }[];
  }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.checkResult.findUnique({
        where: { checklistItemID: data.checklistItemId },
      });

      const checkResult = existing
        ? await tx.checkResult.update({
            where: { id: existing.id },
            data: {
              status: data.status,
              reasoning: data.reasoning,
              confidence: data.confidence,
              aiRunID: data.aiRunId,
            },
          })
        : await tx.checkResult.create({
            data: {
              analysisID: data.analysisId,
              checklistItemID: data.checklistItemId,
              status: data.status,
              reasoning: data.reasoning,
              confidence: data.confidence,
              aiRunID: data.aiRunId,
            },
          });

      await tx.evidenceReference.deleteMany({
        where: { checkResultID: checkResult.id },
      });

      if (data.evidence.length > 0) {
        await tx.evidenceReference.createMany({
          data: data.evidence.map((item) => ({
            checkResultID: checkResult.id,
            documentChunkID: item.documentChunkId,
            pageNumber: item.pageNumber,
            quote: item.quote,
            startOffset: item.startOffset,
            endOffset: item.endOffset,
          })),
        });
      }

      return checkResult;
    });
  }

  async deleteDocumentDataForAnalysis(analysisId: string) {
    const pdfFile = await prisma.uploadedFile.findFirst({
      where: {
        analysisID: analysisId,
        type: UploadedFileType.annual_account_pdf,
      },
    });

    if (!pdfFile) {
      return;
    }

    await prisma.documentPage.deleteMany({
      where: { uploadedFileID: pdfFile.id },
    });
  }
}

export const analysisRepository = new AnalysisRepository();
