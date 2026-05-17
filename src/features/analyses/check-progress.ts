export type AnalysisCheckProgress = {
  done: boolean;
  status: "checking" | "completed" | "failed";
  completedCount: number;
  totalCount: number;
  /** When true, the client should wait before requesting the next batch. */
  rateLimited?: boolean;
  retryAfterMs?: number;
};
