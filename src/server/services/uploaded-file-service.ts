import { z } from "zod";

import { UploadedFileType } from "@/generated/prisma/enums";
import { ALLOWED_UPLOAD_MIME_TYPES } from "@/features/analyses/constants";
import { FileValidationError } from "@/lib/errors";
import { env } from "@/lib/env";
import type { FileStorage } from "@/lib/storage/types";
import { fileStorage } from "@/lib/storage/local-file-storage";
import { analysisRepository } from "@/server/services/analysis-repository";

const uploadPdfSchema = z.instanceof(File);

export type UploadPdfInput = z.infer<typeof uploadPdfSchema>;

export class UploadedFileService {
  constructor(private readonly storage: FileStorage = fileStorage) {}

  async saveAnnualAccountPdf(analysisId: string, pdf: UploadPdfInput) {
    const parsed = uploadPdfSchema.parse(pdf);

    validateFile(parsed, "pdf", "Annual account PDF");

    const pdfBuffer = Buffer.from(await parsed.arrayBuffer());
    const storedPdf = await this.storage.save(
      analysisId,
      parsed.name,
      pdfBuffer,
    );

    const existingPdf = await analysisRepository.getUploadedFiles(analysisId);
    const previousPdf = existingPdf.find(
      (file) => file.type === UploadedFileType.annual_account_pdf,
    );

    if (previousPdf) {
      await analysisRepository.deleteUploadedFile(previousPdf.id);
    }

    const pdfRecord = await analysisRepository.createUploadedFile(analysisId, {
      type: UploadedFileType.annual_account_pdf,
      storageKey: storedPdf.storageKey,
      originalFileName: storedPdf.originalFileName,
      mimeType: storedPdf.mimeType,
      sizeBytes: storedPdf.sizeBytes,
      checksum: storedPdf.checksum,
    });

    return { pdfRecord };
  }
}

function validateFile(
  file: File,
  kind: keyof typeof ALLOWED_UPLOAD_MIME_TYPES,
  label: string,
) {
  if (file.size === 0) {
    throw new FileValidationError(`${label} is empty.`);
  }

  if (file.size > env.MAX_UPLOAD_BYTES) {
    throw new FileValidationError(
      `${label} exceeds the maximum upload size of ${env.MAX_UPLOAD_BYTES} bytes.`,
    );
  }

  const allowed: readonly string[] = ALLOWED_UPLOAD_MIME_TYPES[kind];

  if (!allowed.includes(file.type)) {
    throw new FileValidationError(`${label} has an unsupported file type.`);
  }
}

export const uploadedFileService = new UploadedFileService();
