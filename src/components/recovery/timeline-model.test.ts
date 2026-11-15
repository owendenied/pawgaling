import { describe, expect, it } from "vitest";

import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import type { CheckIn } from "@/lib/types/recovery";

import {
  healingTimeline,
  NARROW_TRACK,
  spreadStops,
  WIDE_TRACK,
} from "./timeline-model";

// Noon in Manila, so "today" and "tomorrow" are unambiguous. The plan
// started on Nov 12, so Nov 14 is its day 3.
const NOW = new Date("2026-11-14T12:00:00+08:00");
const PLAN: { startedOn: string; sourceCheckId: string | null } = {
  startedOn: "2026-11-12",
  sourceCheckId: null,
};

function checkIn(
  id: string,
  dueAt: string,
  done?: { trend: "better" | "same" | "worse" | null; at?: string },
): CheckIn {
  return {
    id,
    planId: "plan",
    dueAt,
    completedAt: done ? (done.at ?? dueAt) : null,
    answers: null,
    notes: null,
    media: [],
    result:
      done && done.trend
        ? {
            urgency: "monitor",
            redFlagMatches: [],
            ai: {
              trend: done.trend,
              urgency: "monitor",
              summary: "Summary",
              observations: ["One"],
              watchFor: ["Sign"],
              redFlags: [],
            },
            model: "mock",
            promptVersion: "mock",
            disclaimer: DISCLAIMERS,
          }
        : null,
  };
}

const timeline = (checkIns: CheckIn[], plan = PLAN, now = NOW) =>
  healingTimeline({ plan, checkIns, petId: "pet", now });

const states = (stops: ReturnType<typeof timeline>["stops"]) =>
  stops.map((stop) => `${stop.kind}:${stop.state}`);

describe("healingTimeline", () => {
  it("runs from the start through each check-in, in order of time", () => {
    const { stops } = timeline([
      checkIn("c2", "2026-11-15T09:00:00+08:00"),
      checkIn("c1", "2026-11-13T18:00:00+08:00", { trend: "better" }),
      checkIn("c3", "2026-11-16T09:00:00+08:00"),
    ]);
    expect(states(stops)).toEqual([
      "start:done",
      "check-in:done",
      "check-in:next",
      "check-in:upcoming",
    ]);
    expect(stops.map((stop) => stop.label)).toEqual([
      "Day 1",
      "Day 2",
      "Day 4",
      "Day 5",
    ]);
    expect(stops.map((stop) => stop.caption)).toEqual([
      "Start",
      "Better",
      "Next",
      null,
    ]);
  });

  it("places each stop by its real day, so gaps show time passing", () => {
    const { stops, today, lastDay, summary } = timeline([
      checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "better" }),
      checkIn("c2", "2026-11-16T09:00:00+08:00"),
      checkIn("c3", "2026-11-22T09:00:00+08:00"),
    ]);
    // Days 1, 2, 5 and 11 of an 11-day scale. On a wide track days 1 and
    // 2 are too close for two full stops, so day 2 moves out to the
    // smallest gap; day 5 stays exactly where time puts it.
    expect(stops.map((stop) => stop.day)).toEqual([1, 2, 5, 11]);
    expect(stops[0].positionWide).toBe(0);
    expect(stops[1].positionWide).toBeCloseTo(0.16);
    expect(stops[2].positionWide).toBeCloseTo(0.4);
    expect(stops[3].positionWide).toBe(1);
    expect(lastDay).toBe(11);
    // Today is day 3: a third of the way from day 2's stop to day 5's.
    expect(today.day).toBe(3);
    expect(today.positionWide).toBeCloseTo(0.16 + (0.4 - 0.16) / 3);
    expect(summary).toBe("Day 3 of 11");
    // A narrow track needs more room between full stops, so it nudges
    // both early stops, and today moves with them.
    expect(stops[1].position).toBeCloseTo(0.3);
    expect(stops[2].position).toBeCloseTo(0.6);
    expect(today.position).toBeCloseTo(0.3 + (0.6 - 0.3) / 3);
  });

  it("puts today on the stop that is due today", () => {
    const { stops, today } = timeline([
      checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "better" }),
      checkIn("c2", "2026-11-14T18:00:00+08:00"),
      checkIn("c3", "2026-11-16T09:00:00+08:00"),
    ]);
    expect(today.position).toBeCloseTo(stops[2].position);
    expect(today.positionWide).toBeCloseTo(stops[2].positionWide);
  });

  it("holds today at the end once the last check-in's day has passed", () => {
    const { today, summary, stops } = timeline(
      [checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "better" })],
      PLAN,
      new Date("2026-11-20T12:00:00+08:00"),
    );
    expect(today.position).toBe(stops.at(-1)?.position);
    expect(summary).toBe("Day 9");
  });

  it("names each stop's state for screen readers", () => {
    const { stops, nextUp } = timeline([
      checkIn("c1", "2026-11-13T18:00:00+08:00", { trend: "better" }),
      checkIn("c2", "2026-11-15T09:00:00+08:00"),
      checkIn("c3", "2026-11-16T09:00:00+08:00"),
    ]);
    expect(stops[0].name).toBe("Started Thu, Nov 12, done");
    expect(stops[1]).toMatchObject({
      name: "Day 2 check-in, done, better",
      trend: "better",
      href: "/recovery/check-in/c1",
    });
    expect(stops[2]).toMatchObject({
      name: "Day 4 check-in, due Tomorrow, 9:00 AM. Check in",
      href: "/recovery/check-in?pet=pet",
    });
    expect(stops[3].name).toMatch(/^Day 5 check-in, coming up /);
    expect(stops[3].href).toBeNull();
    expect(nextUp).toEqual({
      kind: "check-in",
      title: "Day 4 check-in",
      when: "Tomorrow, 9:00 AM",
      late: false,
      href: "/recovery/check-in?pet=pet",
    });
  });

  it("shows About the same, and Done when there's no trend", () => {
    const { stops } = timeline([
      checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "same" }),
      checkIn("c2", "2026-11-14T09:00:00+08:00", { trend: null }),
    ]);
    // Short under the stop, in full in its name.
    expect(stops[1]).toMatchObject({
      caption: "The same",
      name: "Day 2 check-in, done, about the same",
    });
    expect(stops[2]).toMatchObject({
      caption: "Done",
      trend: null,
      name: "Day 3 check-in, done",
    });
  });

  it("marks a passed-over open check-in as skipped, never missed", () => {
    const { stops } = timeline([
      checkIn("c1", "2026-11-13T09:00:00+08:00"),
      checkIn("c2", "2026-11-14T09:00:00+08:00", { trend: "better" }),
      checkIn("c3", "2026-11-15T09:00:00+08:00"),
    ]);
    expect(states(stops)).toEqual([
      "start:done",
      "check-in:skipped",
      "check-in:done",
      "check-in:next",
    ]);
    expect(stops[1]).toMatchObject({
      caption: "Skipped",
      name: "Day 2 check-in, skipped",
      href: null,
    });
    expect(JSON.stringify(stops)).not.toMatch(/missed/i);
  });

  it("keeps a late check-in next, with a gentle 'was due'", () => {
    const { stops, nextUp } = timeline([
      checkIn("c1", "2026-11-13T09:00:00+08:00"),
    ]);
    expect(stops[1]).toMatchObject({
      state: "next",
      name: "Day 2 check-in, was due Yesterday, 9:00 AM. Check in",
    });
    expect(nextUp).toMatchObject({
      kind: "check-in",
      late: true,
      when: "Yesterday, 9:00 AM",
    });
  });

  it("says the plan can end once every check-in is done", () => {
    const { stops, nextUp } = timeline([
      checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "better" }),
    ]);
    expect(states(stops)).toEqual(["start:done", "check-in:done"]);
    expect(nextUp).toEqual({ kind: "all-done" });
  });

  it("tells two check-ins on one day apart by time, and keeps them apart", () => {
    const { stops, twiceADay } = timeline([
      checkIn("a", "2026-11-15T09:00:00+08:00"),
      checkIn("b", "2026-11-15T18:00:00+08:00"),
    ]);
    expect(stops[1].label).toBe("Day 4, 9:00 AM");
    expect(stops[2].label).toBe("Day 4, 6:00 PM");
    expect(twiceADay).toBe(true);
    expect(stops[2].position - stops[1].position).toBeCloseTo(
      NARROW_TRACK.keyGap,
    );
    expect(stops[2].positionWide - stops[1].positionWide).toBeCloseTo(
      WIDE_TRACK.keyGap,
    );
    expect(stops[2].position).toBe(1);
  });

  it("says when no day has two check-ins", () => {
    expect(
      timeline([checkIn("a", "2026-11-15T09:00:00+08:00")]).twiceADay,
    ).toBe(false);
  });

  it("links the start to the check that began the plan, when there is one", () => {
    const { stops } = timeline([], {
      startedOn: "2026-11-12",
      sourceCheckId: "check-1",
    });
    expect(stops).toHaveLength(1);
    expect(stops[0]).toMatchObject({
      state: "done",
      caption: "Start",
      href: "/check/check-1",
      position: 0,
    });
  });

  it("pops the check-in the owner just came back from, and no other", () => {
    const checkIns = [
      checkIn("old", "2026-11-13T09:00:00+08:00", { trend: "better" }),
      checkIn("new", "2026-11-14T09:00:00+08:00", {
        trend: "better",
        at: "2026-11-14T11:56:00+08:00",
      }),
    ];
    const fresh = (justDoneId?: string) =>
      healingTimeline({
        plan: PLAN,
        checkIns,
        petId: "pet",
        now: NOW,
        justDoneId,
      }).stops.map((stop) => stop.fresh);

    expect(fresh("new")).toEqual([false, false, true]);
    // Not on an ordinary visit, and not for one finished long ago.
    expect(fresh()).toEqual([false, false, false]);
    expect(fresh("old")).toEqual([false, false, false]);
  });

  it("draws only the stops that matter full size on a long plan", () => {
    // Fourteen daily check-ins; the first three are done.
    const days = Array.from({ length: 14 }, (_, index) => index + 13);
    const { stops } = timeline(
      days.map((day, index) =>
        checkIn(
          `c${index}`,
          `2026-11-${day}T09:00:00+08:00`,
          index < 3 ? { trend: "better" } : undefined,
        ),
      ),
      PLAN,
      new Date("2026-11-15T20:00:00+08:00"),
    );
    // The start, the newest answer, the next one and the last, on a
    // track of any width.
    const key = ["Day 1", "Day 4", "Day 5", "Day 15"];
    expect(
      stops.filter((stop) => stop.prominent).map((stop) => stop.label),
    ).toEqual(key);
    expect(
      stops.filter((stop) => stop.prominentWide).map((stop) => stop.label),
    ).toEqual(key);
    // Every stop keeps its order and its name, and fits the track.
    for (const positions of [
      stops.map((stop) => stop.position),
      stops.map((stop) => stop.positionWide),
    ]) {
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(positions[0]).toBe(0);
      expect(positions.at(-1)).toBe(1);
      expect(new Set(positions).size).toBe(positions.length);
    }
    expect(stops.every((stop) => stop.name.length > 0)).toBe(true);
  });

  it("draws a week of check-ins full size on a wide track only", () => {
    const { stops } = timeline(
      [13, 14, 15, 16, 17].map((day, index) =>
        checkIn(
          `c${index}`,
          `2026-11-${day}T09:00:00+08:00`,
          index < 1 ? { trend: "better" } : undefined,
        ),
      ),
    );
    expect(stops.every((stop) => stop.prominentWide)).toBe(true);
    // A phone keeps the start, the newest answer, the next and the last.
    expect(stops.map((stop) => stop.prominent)).toEqual([
      true,
      true,
      true,
      false,
      false,
      true,
    ]);
  });
});

describe("spreadStops", () => {
  it("leaves stops with room where time put them", () => {
    expect(spreadStops([0, 0.5, 1], [true, true, true], 0.2)).toEqual([
      0, 0.5, 1,
    ]);
  });

  it("pushes a crowded stop away from the one before it", () => {
    const placed = spreadStops([0, 0.05, 1], [true, true, true], 0.2);
    expect(placed[1]).toBeCloseTo(0.2);
  });

  it("pulls crowded stops back from the end, keeping their order", () => {
    const placed = spreadStops([0, 0.95, 1], [true, true, true], 0.2);
    expect(placed[2]).toBe(1);
    expect(placed[1]).toBeCloseTo(0.8);
  });

  it("shrinks every gap when the track can't hold them all", () => {
    const placed = spreadStops(
      [0, 0, 0, 0, 0, 0, 0, 0],
      [true, true, true, true, true, true, true, true],
      0.2,
    );
    expect(placed[0]).toBeCloseTo(0);
    expect(placed.at(-1)).toBeCloseTo(1);
    for (let index = 1; index < placed.length; index += 1) {
      expect(placed[index] - placed[index - 1]).toBeCloseTo(1 / 7);
    }
  });

  it("gives small dots a smaller gap than full stops", () => {
    const placed = spreadStops([0, 0, 1], [true, false, true], 0.2);
    expect(placed[1]).toBeCloseTo(0.05);
  });
});
