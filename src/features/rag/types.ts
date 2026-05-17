export type DocumentChunkCandidate = {
  chunkIndex: number;
  pageNumber: number;
  startOffset: number | null;
  endOffset: number | null;
  content: string;
};

export type RankedChunk = DocumentChunkCandidate & {
  score: number;
  chunkId?: string;
};
