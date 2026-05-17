export { ErrorCode } from "@/lib/errors/codes";
export { AiRateLimitError } from "@/lib/errors/ai-rate-limit-error";
export {
  AnalysisRunError,
  AppError,
  FileValidationError,
  NotFoundError,
  ParsingError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors/app-error";

import { Prisma } from "@/generated/prisma/client";

import { AppError } from "@/lib/errors/app-error";

export function toUserMessage(error: unknown): string {
  if (error instanceof AppError && error.isOperational) {
    return error.message;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2022"
  ) {
    return "Databaseschema is verouderd. Voer npm run prisma:migrate uit en probeer opnieuw.";
  }

  return "Er is iets misgegaan. Probeer het later opnieuw.";
}
