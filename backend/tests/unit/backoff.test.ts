import { describe, expect, it } from "vitest";
import { retryDelayMs } from "../../src/worker/backoff.js";
describe("retryDelayMs", () => {
  it("grows exponentially with zero jitter", () => {
    expect(retryDelayMs(1, 1000, 0)).toBe(1000);
    expect(retryDelayMs(3, 1000, 0)).toBe(4000);
  });
});
