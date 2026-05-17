export const ErrorCode = {
  VALIDATION: "VALIDATION",
  NOT_FOUND: "NOT_FOUND",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  FILE_VALIDATION: "FILE_VALIDATION",
  PARSING: "PARSING",
  ANALYSIS_RUN: "ANALYSIS_RUN",
  DATABASE: "DATABASE",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
