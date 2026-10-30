import { describe, expect, it } from "vitest";

import { checkInTimes } from "./schedule";

// 6:00 PM on Oct 30 in Manila.
const EVENING = new Date("2026-10-30T18:00:00+08:00");

describe("checkInTimes", () => {
  it("starts tomorrow morning when the result says to check in in a day", () => {
    expect(
      checkInTimes(
        { frequency: "daily", timeOfDay: "morning", days: 3 },
        24,
        EVENING,
      ),
    ).toEqual([
      "2026-10-31T09:00:00+08:00",
      "2026-11-01T09:00:00+08:00",
      "2026-11-02T09:00:00+08:00",
    ]);
  });

  it("checks in twice a day, starting with the first time far enough away", () => {
    expect(
      checkInTimes(
        { frequency: "twice_daily", timeOfDay: "morning", days: 3 },
        12,
        EVENING,
      ),
    ).toEqual([
      "2026-10-31T09:00:00+08:00",
      "2026-10-31T18:00:00+08:00",
      "2026-11-01T09:00:00+08:00",
      "2026-11-01T18:00:00+08:00",
      "2026-11-02T09:00:00+08:00",
      "2026-11-02T18:00:00+08:00",
    ]);
  });

  it("can start the same day when the result asks for a quick follow-up", () => {
    const morning = new Date("2026-10-30T08:00:00+08:00");
    expect(
      checkInTimes(
        { frequency: "daily", timeOfDay: "evening", days: 3 },
        4,
        morning,
      )[0],
    ).toBe("2026-10-30T18:00:00+08:00");
  });

  it("skips a day between check-ins every other day", () => {
    expect(
      checkInTimes(
        { frequency: "every_other_day", timeOfDay: "evening", days: 5 },
        24,
        EVENING,
      ),
    ).toEqual([
      "2026-10-31T18:00:00+08:00",
      "2026-11-02T18:00:00+08:00",
      "2026-11-04T18:00:00+08:00",
    ]);
  });

  it("crosses into the next month and year in Manila time", () => {
    const newYearsEve = new Date("2026-12-31T20:00:00+08:00");
    expect(
      checkInTimes(
        { frequency: "daily", timeOfDay: "morning", days: 3 },
        24,
        newYearsEve,
      ),
    ).toEqual([
      "2027-01-01T09:00:00+08:00",
      "2027-01-02T09:00:00+08:00",
      "2027-01-03T09:00:00+08:00",
    ]);
  });
});
