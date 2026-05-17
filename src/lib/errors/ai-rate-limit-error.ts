import { AppError } from "@/lib/errors/app-error";

export class AiRateLimitError extends AppError {
  readonly retryAfterMs: number;

  constructor(retryAfterMs: number, cause?: unknown) {
    super(
      "AI provider rate limit reached. Checks will resume automatically after a short wait.",
      {
        code: "ANALYSIS_RUN",
        statusCode: 429,
        cause,
        isOperational: true,
      },
    );
    this.name = "AiRateLimitError";
    this.retryAfterMs = retryAfterMs;
  }
}
