import { describe, expect, it } from "vitest";
import { TRPCClientError } from "@trpc/client";
import { shouldRetryTransientFetch, transientRetryDelay } from "../shared/queryRecovery";

describe("transient query recovery", () => {
  it("retries network interruptions but stops after two attempts", () => {
    expect(shouldRetryTransientFetch(0, new TypeError("Failed to fetch"))).toBe(true);
    expect(shouldRetryTransientFetch(1, new TypeError("Failed to fetch"))).toBe(true);
    expect(shouldRetryTransientFetch(2, new TypeError("Failed to fetch"))).toBe(false);
  });

  it("retries the tRPC Failed to fetch error but not validation or authorization errors", () => {
    expect(shouldRetryTransientFetch(0, new TRPCClientError("Failed to fetch"))).toBe(true);
    expect(shouldRetryTransientFetch(0, new TRPCClientError("UNAUTHORIZED"))).toBe(false);
    expect(shouldRetryTransientFetch(0, new Error("Bad request"))).toBe(false);
  });

  it("recovers a simulated protected admin batch after one transient interruption", async () => {
    let attempts = 0;
    let result: { overview: string; results: string } | undefined;
    let error: unknown;
    while (!result && !error) {
      try {
        attempts += 1;
        if (attempts === 1) throw new TypeError("Failed to fetch");
        result = { overview: "loaded", results: "loaded" };
      } catch (caught) {
        if (!shouldRetryTransientFetch(attempts - 1, caught)) error = caught;
      }
    }
    expect(attempts).toBe(2);
    expect(result).toEqual({ overview: "loaded", results: "loaded" });
    expect(error).toBeUndefined();
  });

  it("does not retry an authorization failure in the protected admin batch", () => {
    expect(shouldRetryTransientFetch(0, new TRPCClientError("UNAUTHORIZED"))).toBe(false);
  });

  it("uses bounded exponential delays", () => {
    expect(transientRetryDelay(0)).toBe(500);
    expect(transientRetryDelay(1)).toBe(1000);
    expect(transientRetryDelay(2)).toBe(2000);
    expect(transientRetryDelay(5)).toBe(2000);
  });
});
