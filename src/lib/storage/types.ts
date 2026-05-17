export type StoredFile = {
  storageKey: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  checksum: string;
};

export interface FileStorage {
  save(
    analysisId: string,
    fileName: string,
    data: Buffer,
  ): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer>;
  delete(storageKey: string): Promise<void>;
}
