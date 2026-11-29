import { describe, expect, it } from "vitest";
import { nextDayStart } from "../../src/utils/dates.js";

describe("nextDayStart", () => {
  it("uses the next midnight in the configured timezone across DST", () => {
    expect(
      nextDayStart(
        new Date("2026-03-08T20:00:00.000Z"),
        "America/New_York",
      ).toISOString(),
    ).toBe("2026-03-09T04:00:00.000Z");
  });
});
