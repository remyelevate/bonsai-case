import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/env";
import type { FileStorage, StoredFile } from "@/lib/storage/types";

export class LocalFileStorage implements FileStorage {
  private readonly rootPath: string;

  constructor(rootPath = env.STORAGE_PATH) {
    this.rootPath = path.resolve(rootPath);
  }

  async save(
    analysisId: string,
    fileName: string,
    data: Buffer,
  ): Promise<StoredFile> {
    const safeName = path.basename(fileName);
    const storageKey = path.join(analysisId, `${Date.now()}-${safeName}`);
    const absolutePath = path.join(this.rootPath, storageKey);

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, data);

    const checksum = createHash("sha256").update(data).digest("hex");

    return {
      storageKey,
      originalFileName: safeName,
      mimeType: inferMimeType(safeName),
      sizeBytes: data.byteLength,
      checksum,
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    const absolutePath = path.join(this.rootPath, storageKey);
    return readFile(absolutePath);
  }

  async delete(storageKey: string): Promise<void> {
    const absolutePath = path.join(this.rootPath, storageKey);
    await rm(absolutePath, { force: true });
  }
}

function inferMimeType(fileName: string): string {
  const extension = path.extname(fileName).toLowerCase();

  switch (extension) {
    case ".pdf":
      return "application/pdf";
    case ".xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case ".xls":
      return "application/vnd.ms-excel";
    default:
      return "application/octet-stream";
  }
}

export const fileStorage = new LocalFileStorage();
