import { describe, expect, it } from "vitest";

import type { Medication } from "@/lib/types/recovery";

import { doseWeek, formatDoseTime } from "./dose-week-model";

// Saturday, Nov 14, 2026, at noon in Manila: the week runs Nov 9 to 15.
const NOW = new Date("2026-11-14T12:00:00+08:00");

const medicine = (over: Partial<Medication> = {}): Medication => ({
  id: "med",
  planId: "plan",
  name: "Prescribed medicine",
  instructions: "As written on the label",
  doseTimes: ["08:00"],
  startOn: "2026-11-12",
  endOn: "2026-11-18",
  ...over,
});

const given = (day: string, time = "08:00", medicationId = "med") => ({
  medicationId,
  scheduledFor: `${day}T${time}:00+08:00`,
});

describe("doseWeek", () => {
  it("runs Monday to Sunday of today's week, in Manila", () => {
    const { days } = doseWeek({ medications: [], given: [], now: NOW });
    expect(days.map((day) => day.date)).toEqual([
      "2026-11-09",
      "2026-11-10",
      "2026-11-11",
      "2026-11-12",
      "2026-11-13",
      "2026-11-14",
      "2026-11-15",
    ]);
    expect(days.map((day) => day.letter).join("")).toBe("MTWTFSS");
    expect(days.filter((day) => day.isToday).map((day) => day.name)).toEqual([
      "Saturday",
    ]);
  });

  it("starts the week on Monday even when today is a Sunday", () => {
    const { days } = doseWeek({
      medications: [],
      given: [],
      now: new Date("2026-11-15T23:30:00+08:00"),
    });
    expect(days[0].date).toBe("2026-11-09");
    expect(days[6]).toMatchObject({ date: "2026-11-15", isToday: true });
  });

  it("takes the day from Manila, not from the server's clock", () => {
    // 17:00 UTC on Friday is already 1 AM on Saturday in Manila.
    const { days } = doseWeek({
      medications: [],
      given: [],
      now: new Date("2026-11-13T17:00:00Z"),
    });
    expect(days.find((day) => day.isToday)?.date).toBe("2026-11-14");
  });

  it("marks each day's dose as given, due, open, ahead or off", () => {
    const { rows } = doseWeek({
      medications: [medicine()],
      given: [given("2026-11-12")],
      now: NOW,
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ time: "08:00", timeLabel: "8:00 AM" });
    expect(rows[0].cells.map((cell) => cell.state)).toEqual([
      "off", // Mon: before the medicine started
      "off",
      "off",
      "given", // Thu
      "open", // Fri: not marked, never called missed
      "due", // Sat: today
      "ahead", // Sun
    ]);
    expect(rows[0].cells[5].slot).toBe("2026-11-14T08:00:00+08:00");
  });

  it("keeps today's dose due all day, before and after its time", () => {
    const state = (now: string) =>
      doseWeek({ medications: [medicine()], given: [], now: new Date(now) })
        .rows[0].cells[5].state;
    expect(state("2026-11-14T06:00:00+08:00")).toBe("due");
    expect(state("2026-11-14T22:00:00+08:00")).toBe("due");
  });

  it("shows today's dose as given once it's marked", () => {
    const { rows } = doseWeek({
      medications: [medicine()],
      given: [given("2026-11-14")],
      now: NOW,
    });
    expect(rows[0].cells[5].state).toBe("given");
  });

  it("matches a mark saved in another time zone's notation", () => {
    const { rows } = doseWeek({
      medications: [medicine()],
      given: [{ medicationId: "med", scheduledFor: "2026-11-14T00:00:00Z" }],
      now: NOW,
    });
    expect(rows[0].cells[5].state).toBe("given");
  });

  it("gives every dose time its own row, earliest first", () => {
    const { rows } = doseWeek({
      medications: [medicine({ doseTimes: ["20:00", "08:00"] })],
      given: [given("2026-11-14", "20:00")],
      now: NOW,
    });
    expect(rows.map((row) => row.timeLabel)).toEqual(["8:00 AM", "8:00 PM"]);
    expect(rows[0].cells[5].state).toBe("due");
    expect(rows[1].cells[5].state).toBe("given");
  });

  it("keeps two medicines' marks apart", () => {
    const { rows } = doseWeek({
      medications: [medicine(), medicine({ id: "other", name: "Second" })],
      given: [given("2026-11-14", "08:00", "other")],
      now: NOW,
    });
    expect(rows.map((row) => row.medicationName)).toEqual([
      "Prescribed medicine",
      "Second",
    ]);
    expect(rows[0].cells[5].state).toBe("due");
    expect(rows[1].cells[5].state).toBe("given");
  });

  it("leaves out a medicine that doesn't run this week", () => {
    const { rows } = doseWeek({
      medications: [
        medicine({ startOn: "2026-11-16", endOn: null }),
        medicine({ id: "old", startOn: "2026-11-01", endOn: "2026-11-08" }),
      ],
      given: [],
      now: NOW,
    });
    expect(rows).toEqual([]);
  });

  it("runs a medicine with no end date through the week", () => {
    const { rows } = doseWeek({
      medications: [medicine({ endOn: null })],
      given: [],
      now: NOW,
    });
    expect(rows[0].cells[6].state).toBe("ahead");
  });

  it("never uses the word missed", () => {
    const week = doseWeek({ medications: [medicine()], given: [], now: NOW });
    expect(JSON.stringify(week)).not.toMatch(/miss/i);
  });
});

describe("formatDoseTime", () => {
  it("writes times the way the rest of the app does", () => {
    expect(formatDoseTime("08:00")).toBe("8:00 AM");
    expect(formatDoseTime("20:30")).toBe("8:30 PM");
    expect(formatDoseTime("00:05")).toBe("12:05 AM");
    expect(formatDoseTime("12:00")).toBe("12:00 PM");
  });
});
