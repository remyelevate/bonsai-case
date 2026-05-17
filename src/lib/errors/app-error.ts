import type { ErrorCode } from "@/lib/errors/codes";

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly isOperational: boolean;

  constructor(
    message: string,
    options: {
      code: ErrorCode;
      statusCode?: number;
      cause?: unknown;
      isOperational?: boolean;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
    this.isOperational = options.isOperational ?? true;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "VALIDATION",
      statusCode: 400,
      cause,
      isOperational: true,
    });
    this.name = "ValidationError";
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, {
      code: "NOT_FOUND",
      statusCode: 404,
      isOperational: true,
    });
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(message, {
      code: "UNAUTHORIZED",
      statusCode: 401,
      isOperational: true,
    });
    this.name = "UnauthorizedError";
  }
}

export class FileValidationError extends AppError {
  constructor(message: string) {
    super(message, {
      code: "FILE_VALIDATION",
      statusCode: 400,
      isOperational: true,
    });
    this.name = "FileValidationError";
  }
}

export class ParsingError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "PARSING",
      statusCode: 422,
      cause,
      isOperational: true,
    });
    this.name = "ParsingError";
  }
}

export class AnalysisRunError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "ANALYSIS_RUN",
      statusCode: 500,
      cause,
      isOperational: true,
    });
    this.name = "AnalysisRunError";
  }
}
