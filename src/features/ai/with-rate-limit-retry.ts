import {
  getRetryAfterMsFromError,
  isRateLimitError,
} from "@/features/ai/parse-rate-limit-error";
import { AiRateLimitError } from "@/lib/errors/ai-rate-limit-error";

export type RateLimitRetryOptions = {
  maxAttempts?: number;
  fallbackRetryAfterMs?: number;
  bufferMs?: number;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Retries only on provider quota / rate-limit errors, waiting for the
 * provider-suggested delay when available.
 */
export async function withRateLimitRetry<T>(
  operation: () => Promise<T>,
  options: RateLimitRetryOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 6;
  const fallbackRetryAfterMs = options.fallbackRetryAfterMs ?? 15_000;
  const bufferMs = options.bufferMs ?? 500;

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (!isRateLimitError(error) || attempt >= maxAttempts) {
        if (isRateLimitError(error)) {
          const retryAfterMs =
            getRetryAfterMsFromError(error, fallbackRetryAfterMs) + bufferMs;

          throw new AiRateLimitError(retryAfterMs, error);
        }

        throw error;
      }

      const retryAfterMs =
        getRetryAfterMsFromError(error, fallbackRetryAfterMs) + bufferMs;

      await sleep(retryAfterMs);
    }
  }

  throw lastError;
}
