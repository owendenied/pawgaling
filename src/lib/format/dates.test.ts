import { describe, expect, it } from "vitest";

import {
  daysFrom,
  doseStreak,
  formatAge,
  formatDay,
  formatDayAndTime,
  formatDueIn,
  formatFullDate,
  formatFullDateAndTime,
  manilaDay,
} from "./dates";

// 11:30 PM on Oct 4 in Manila, when UTC is still on the afternoon of Oct 4.
const now = new Date("2026-10-04T23:30:00+08:00");

describe("Manila dates", () => {
  it("uses the Manila calendar day, not the device's", () => {
    // 1:30 AM Oct 5 in Manila is still Oct 4 in UTC.
    expect(manilaDay("2026-10-04T17:30:00Z")).toBe("2026-10-05");
    expect(manilaDay("2026-10-05")).toBe("2026-10-05");
  });

  it("counts days across midnight and month ends", () => {
    expect(daysFrom(now, "2026-10-05T00:10:00+08:00")).toBe(1);
    expect(daysFrom(now, "2026-11-03")).toBe(30);
    expect(daysFrom(now, "2026-10-02")).toBe(-2);
  });

  it("names nearby days in words", () => {
    expect(formatDay("2026-10-04", now)).toBe("Today");
    expect(formatDay("2026-10-05", now)).toBe("Tomorrow");
    expect(formatDay("2026-10-03", now)).toBe("Yesterday");
    expect(formatDay("2026-10-12", now)).toBe("Mon, Oct 12");
  });

  it("adds the time for timestamps", () => {
    expect(formatDayAndTime("2026-10-05T09:00:00+08:00", now)).toBe(
      "Tomorrow, 9:00 AM",
    );
  });

  it("says how far away something due is", () => {
    expect(formatDueIn("2026-10-04", now)).toBe("Due today");
    expect(formatDueIn("2026-10-11", now)).toBe("Due in 7 days");
    expect(formatDueIn("2026-10-03", now)).toBe("Overdue by 1 day");
    expect(formatDueIn("2026-10-01", now)).toBe("Overdue by 3 days");
  });

  it("writes full dates for records", () => {
    expect(formatFullDate("2026-03-14")).toBe("Mar 14, 2026");
  });
});

describe("formatFullDateAndTime", () => {
  it("shows the Manila date and time, whatever the offset", () => {
    expect(formatFullDateAndTime("2026-03-14T01:00:00+00:00")).toBe(
      "Mar 14, 2026, 9:00 AM",
    );
  });
});

describe("formatAge", () => {
  it("uses months under a year and years after", () => {
    expect(formatAge("2026-05-10", now)).toBe("4 months");
    expect(formatAge("2025-10-04", now)).toBe("1 year");
    expect(formatAge("2023-06-15", now)).toBe("3 years");
  });
});

describe("doseStreak", () => {
  it("counts full days in a row, with today only once it's done", () => {
    const given = ["2026-10-02T08:05:00+08:00", "2026-10-03T08:10:00+08:00"];
    expect(doseStreak(given, 1, now)).toBe(2);
    expect(doseStreak([...given, "2026-10-04T08:00:00+08:00"], 1, now)).toBe(3);
  });

  it("breaks on a day with a missed dose", () => {
    const given = ["2026-10-01T08:00:00+08:00", "2026-10-03T08:00:00+08:00"];
    expect(doseStreak(given, 1, now)).toBe(1);
    expect(doseStreak(given, 2, now)).toBe(0);
  });
});
