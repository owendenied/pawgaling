import { describe, expect, it } from "vitest";

import { bestDoseStreak, earnedKeepsakes } from "./keepsakes";

// A dose time on a day of November 2026, Manila time.
const dose = (day: number, time = "08:00") =>
  `2026-11-${String(day).padStart(2, "0")}T${time}:00+08:00`;

describe("bestDoseStreak", () => {
  it("finds the longest run of days with every dose given", () => {
    const given = [1, 2, 3, 5, 6].map((day) => dose(day));
    expect(bestDoseStreak(given, 1)).toBe(3);
  });

  it("counts a day only when all of its doses were given", () => {
    const given = [
      dose(1),
      dose(1, "20:00"),
      dose(2),
      dose(3),
      dose(3, "20:00"),
    ];
    expect(bestDoseStreak(given, 2)).toBe(1);
  });

  it("is 0 without doses", () => {
    expect(bestDoseStreak([], 1)).toBe(0);
  });
});

describe("earnedKeepsakes", () => {
  const medication = { id: "med", doseTimes: ["08:00"] };

  it("earns nothing at first", () => {
    expect(
      earnedKeepsakes({ plans: [], medications: [], doseLogs: [] }),
    ).toEqual([]);
  });

  it("earns the medal for a finished recovery and the cup for two", () => {
    const recovered = { status: "recovered" as const };
    expect(
      earnedKeepsakes({
        plans: [recovered, { status: "active" as const }],
        medications: [],
        doseLogs: [],
      }),
    ).toEqual(["medal"]);
    expect(
      earnedKeepsakes({
        plans: [recovered, recovered],
        medications: [],
        doseLogs: [],
      }),
    ).toEqual(["medal", "cup"]);
  });

  it("earns the star for three days in a row of every dose", () => {
    const logs = (days: number[]) =>
      days.map((day) => ({ medicationId: "med", scheduledFor: dose(day) }));
    expect(
      earnedKeepsakes({
        plans: [],
        medications: [medication],
        doseLogs: logs([1, 2]),
      }),
    ).toEqual([]);
    expect(
      earnedKeepsakes({
        plans: [],
        medications: [medication],
        doseLogs: logs([1, 2, 3]),
      }),
    ).toEqual(["star"]);
  });
});
