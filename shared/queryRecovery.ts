import { TRPCClientError } from "@trpc/client";

export function shouldRetryTransientFetch(failureCount: number, error: unknown) {
  if (failureCount >= 2) return false;
  return error instanceof TypeError || (error instanceof TRPCClientError && error.message === "Failed to fetch");
}

export function transientRetryDelay(attemptIndex: number) {
  return Math.min(500 * 2 ** attemptIndex, 2000);
}
