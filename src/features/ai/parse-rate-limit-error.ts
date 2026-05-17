const RETRY_AFTER_SECONDS_PATTERN =
  /retry in\s+(\d+(?:\.\d+)?)\s*s/i;

const RATE_LIMIT_MARKERS = [
  "quota exceeded",
  "rate limit",
  "rate-limit",
  "resource_exhausted",
  "too many requests",
  "429",
] as const;

export function isRateLimitErrorMessage(message: string): boolean {
  const normalized = message.toLowerCase();

  if (RETRY_AFTER_SECONDS_PATTERN.test(normalized)) {
    return true;
  }

  return RATE_LIMIT_MARKERS.some((marker) => normalized.includes(marker));
}

export function isRateLimitError(error: unknown): boolean {
  if (error instanceof Error) {
    if (isRateLimitErrorMessage(error.message)) {
      return true;
    }

    const cause = error.cause;
    if (cause instanceof Error && isRateLimitErrorMessage(cause.message)) {
      return true;
    }
  }

  return false;
}

/** Parses Google-style "Please retry in 12.246s" from error text. */
export function parseRetryAfterMsFromMessage(message: string): number | null {
  const match = message.match(RETRY_AFTER_SECONDS_PATTERN);

  if (!match) {
    return null;
  }

  const seconds = Number.parseFloat(match[1]);

  if (!Number.isFinite(seconds) || seconds < 0) {
    return null;
  }

  return Math.ceil(seconds * 1000);
}

export function getRetryAfterMsFromError(
  error: unknown,
  fallbackMs: number,
): number {
  const messages: string[] = [];

  if (error instanceof Error) {
    messages.push(error.message);

    if (error.cause instanceof Error) {
      messages.push(error.cause.message);
    }
  }

  for (const message of messages) {
    const parsed = parseRetryAfterMsFromMessage(message);

    if (parsed != null) {
      return parsed;
    }
  }

  return fallbackMs;
}
