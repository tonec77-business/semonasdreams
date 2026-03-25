/**
 * Retry utility for transient failures in async operations.
 * Uses exponential backoff with jitter.
 */

export interface RetryOptions {
  /** Maximum number of retry attempts (default: 2, meaning up to 3 total attempts) */
  maxRetries?: number;
  /** Base delay in ms before first retry (default: 1000) */
  baseDelay?: number;
  /** Maximum delay in ms (default: 10000) */
  maxDelay?: number;
  /** Optional callback for logging retry attempts */
  onRetry?: (attempt: number, error: Error) => void;
  /** Optional function to determine if the error is retryable (default: all errors) */
  isRetryable?: (error: Error) => boolean;
}

/** Default retryable check — retry on transient / rate-limit / network errors */
export function isTransientError(err: Error): boolean {
  const msg = (err.message || '').toLowerCase();
  // Always retryable
  if (msg.includes('timeout') || msg.includes('timed out')) return true;
  if (msg.includes('econnreset') || msg.includes('econnrefused') || msg.includes('socket hang up')) return true;
  if (msg.includes('network') || msg.includes('fetch failed')) return true;
  if (msg.includes('rate limit') || msg.includes('429') || msg.includes('too many requests')) return true;
  if (msg.includes('503') || msg.includes('service unavailable')) return true;
  if (msg.includes('502') || msg.includes('bad gateway')) return true;
  if (msg.includes('500') || msg.includes('internal server error')) return true;
  // Not retryable: auth errors, validation errors, not found
  if (msg.includes('unauthorized') || msg.includes('forbidden') || msg.includes('not found')) return false;
  if (msg.includes('insufficient')) return false;
  // Default: retry unknown errors
  return true;
}

/**
 * Wraps an async function with retry logic.
 * 
 * Usage:
 *   const result = await withRetry(() => fetchSomething(), { maxRetries: 2 });
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 2,
    baseDelay = 1000,
    maxDelay = 10000,
    onRetry,
    isRetryable = isTransientError,
  } = options;

  let lastError: Error;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Don't retry if max attempts reached or error is not retryable
      if (attempt >= maxRetries || !isRetryable(lastError)) {
        throw lastError;
      }

      // Calculate delay with exponential backoff + jitter
      const delay = Math.min(
        baseDelay * Math.pow(2, attempt) + Math.random() * 500,
        maxDelay
      );

      if (onRetry) {
        onRetry(attempt + 1, lastError);
      }

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  // TypeScript safety — should never reach here
  throw lastError!;
}
