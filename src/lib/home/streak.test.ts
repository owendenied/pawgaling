import { describe, expect, it } from "vitest";

import type { DoseLog, Medication } from "@/lib/types/recovery";

import { careStreak, givenOn } from "./streak";

// 3:00 PM in Manila on Nov 14.
const NOW = new Date("2026-11-14T15:00:00+08:00");

function medicine(overrides: Partial<Medication> = {}): Medication {
  return {
    id: "med-1",
    planId: "plan-1",
    name: "Prescribed medicine",
    instructions: "As on the label",
    doseTimes: ["08:00", "20:00"],
    startOn: "2026-11-01",
    endOn: null,
    ...overrides,
  };
}

let next = 0;
function given(day: string, time: string, medicationId = "med-1"): DoseLog {
  next += 1;
  return {
    id: `log-${next}`,
    medicationId,
    scheduledFor: `${day}T${time}:00+08:00`,
    givenAt: `${day}T${time}:00+08:00`,
  };
}

function fullDays(...days: string[]): DoseLog[] {
  return days.flatMap((day) => [given(day, "08:00"), given(day, "20:00")]);
}

describe("careStreak", () => {
  it("is 0 without any medicine or daily check", () => {
    expect(careStreak({ medications: [], doseLogs: [] }, NOW)).toBe(0);
  });

  it("counts daily checks, so a pet with no medicine keeps a streak", () => {
    const checkedDays = new Set(["2026-11-12", "2026-11-13", "2026-11-14"]);
    expect(
      careStreak({ medications: [], doseLogs: [], checkedDays }, NOW),
    ).toBe(3);
  });

  it("counts a day with either the doses or the daily check", () => {
    // Doses on the 12th, the daily check on the 13th.
    const doseLogs = fullDays("2026-11-12");
    const checkedDays = new Set(["2026-11-13"]);
    expect(
      careStreak({ medications: [medicine()], doseLogs, checkedDays }, NOW),
    ).toBe(2);
  });

  it("counts the days in a row with every dose given", () => {
    const doseLogs = fullDays("2026-11-11", "2026-11-12", "2026-11-13");
    expect(careStreak({ medications: [medicine()], doseLogs }, NOW)).toBe(3);
  });

  it("doesn't break while today's doses are still to come", () => {
    const doseLogs = [
      ...fullDays("2026-11-12", "2026-11-13"),
      given("2026-11-14", "08:00"),
    ];
    expect(careStreak({ medications: [medicine()], doseLogs }, NOW)).toBe(2);
  });

  it("adds today once its doses are all in", () => {
    const doseLogs = fullDays("2026-11-12", "2026-11-13", "2026-11-14");
    expect(careStreak({ medications: [medicine()], doseLogs }, NOW)).toBe(3);
  });

  it("stops at a day with a dose missing", () => {
    const doseLogs = [
      ...fullDays("2026-11-10"),
      given("2026-11-11", "08:00"),
      ...fullDays("2026-11-12", "2026-11-13"),
    ];
    expect(careStreak({ medications: [medicine()], doseLogs }, NOW)).toBe(2);
  });

  it("needs every medicine due that day", () => {
    const second = medicine({ id: "med-2", doseTimes: ["09:00"] });
    const doseLogs = [
      ...fullDays("2026-11-12", "2026-11-13"),
      given("2026-11-13", "09:00", "med-2"),
    ];
    expect(
      careStreak({ medications: [medicine(), second], doseLogs }, NOW),
    ).toBe(1);
  });

  it("ends before the medicine started", () => {
    const doseLogs = fullDays("2026-11-12", "2026-11-13");
    expect(
      careStreak(
        { medications: [medicine({ startOn: "2026-11-13" })], doseLogs },
        NOW,
      ),
    ).toBe(1);
  });

  it("counts a dose on the day it was scheduled for, once", () => {
    const doseLogs = [
      given("2026-11-13", "08:00"),
      given("2026-11-13", "08:00"),
    ];
    expect(givenOn(medicine(), doseLogs, "2026-11-13")).toBe(1);
    expect(careStreak({ medications: [medicine()], doseLogs }, NOW)).toBe(0);
  });

  it("reads UTC dose marks in Manila days", () => {
    // 8:00 PM Manila on Nov 13 is 12:00 UTC the same day.
    const doseLogs = [
      given("2026-11-13", "08:00"),
      {
        id: "utc",
        medicationId: "med-1",
        scheduledFor: "2026-11-13T12:00:00.000Z",
        givenAt: "2026-11-13T12:05:00.000Z",
      },
    ];
    expect(careStreak({ medications: [medicine()], doseLogs }, NOW)).toBe(1);
  });
});
