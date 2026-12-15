import { describe, expect, it } from "vitest";
import { withUpstreamTimeout } from "./upstream";

/** A service that never answers: it only stops when the signal aborts. */
const hang = (signal: AbortSignal) => new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));

describe("withUpstreamTimeout", () => {
  it("returns the answer when the service replies in time", async () => {
    await expect(withUpstreamTimeout(async () => 42, 1000)).resolves.toBe(42);
  });

  it("gives up on a service that never answers, with a plain message for the page", async () => {
    await expect(withUpstreamTimeout(hang, 50)).rejects.toThrow("no answer within 0.05 seconds");
  });

  it("passes other failures through unchanged", async () => {
    const fail = async () => {
      throw new Error("USGS IV request failed: 503");
    };
    await expect(withUpstreamTimeout(fail, 1000)).rejects.toThrow("USGS IV request failed: 503");
  });
});
