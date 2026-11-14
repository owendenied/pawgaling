import { describe, expect, it } from "vitest";

import { createMockRecovery } from "@/lib/mock/recovery";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import type { CheckIn } from "@/lib/types/recovery";

import { pathNodes, pathOffset } from "./path-nodes";

// Noon in Manila, so "today" and "tomorrow" are unambiguous.
const NOW = new Date("2026-11-14T12:00:00+08:00");
const PLAN = { startedOn: "2026-11-12", sourceCheckId: null };

function checkIn(
  id: string,
  dueAt: string,
  done?: { trend: "better" | "same" | "worse" | null },
): CheckIn {
  return {
    id,
    planId: "plan",
    dueAt,
    completedAt: done ? dueAt : null,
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

const states = (nodes: ReturnType<typeof pathNodes>) =>
  nodes.map((node) => `${node.kind}:${node.state}`);

describe("pathNodes", () => {
  it("runs from Started through each check-in to the trophy", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [
        checkIn("c2", "2026-11-15T09:00:00+08:00"),
        checkIn("c1", "2026-11-13T18:00:00+08:00", { trend: "better" }),
        checkIn("c3", "2026-11-16T09:00:00+08:00"),
      ],
      petId: "pet",
      now: NOW,
    });
    expect(states(nodes)).toEqual([
      "start:done",
      "check-in:done",
      "check-in:current",
      "check-in:upcoming",
      "trophy:upcoming",
    ]);
    expect(nodes.map((node) => node.label)).toEqual([
      "Started",
      "Day 2",
      "Day 4",
      "Day 5",
      "All better",
    ]);
  });

  it("names each node's state for screen readers", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [
        checkIn("c1", "2026-11-13T18:00:00+08:00", { trend: "better" }),
        checkIn("c2", "2026-11-15T09:00:00+08:00"),
        checkIn("c3", "2026-11-16T09:00:00+08:00"),
      ],
      petId: "pet",
      now: NOW,
    });
    expect(nodes[1]).toMatchObject({
      name: "Day 2 check-in, done, better",
      caption: "Better",
      trend: "better",
      href: "/recovery/check-in/c1",
    });
    expect(nodes[2]).toMatchObject({
      name: "Day 4 check-in, due Tomorrow, 9:00 AM. Check in",
      caption: "Next check-in: Tomorrow, 9:00 AM",
      href: "/recovery/check-in?pet=pet",
    });
    expect(nodes[3].name).toMatch(/^Day 5 check-in, coming up /);
    expect(nodes[3].href).toBeNull();
    expect(nodes.at(-1)?.name).toBe("All better: mark the recovery as done");
  });

  it("shows About the same, and Done with no trend, without a tick colour", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [
        checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "same" }),
        checkIn("c2", "2026-11-14T09:00:00+08:00", { trend: null }),
      ],
      petId: "pet",
      now: NOW,
    });
    expect(nodes[1]).toMatchObject({ caption: "About the same" });
    expect(nodes[2]).toMatchObject({
      caption: null,
      name: "Day 3 check-in, done",
    });
  });

  it("marks a passed-over open check-in as skipped, never missed", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [
        checkIn("c1", "2026-11-13T09:00:00+08:00"),
        checkIn("c2", "2026-11-14T09:00:00+08:00", { trend: "better" }),
        checkIn("c3", "2026-11-15T09:00:00+08:00"),
      ],
      petId: "pet",
      now: NOW,
    });
    expect(states(nodes)).toEqual([
      "start:done",
      "check-in:skipped",
      "check-in:done",
      "check-in:current",
      "trophy:upcoming",
    ]);
    expect(nodes[1]).toMatchObject({
      caption: "Skipped",
      name: "Day 2 check-in, skipped",
    });
  });

  it("keeps a late check-in current, with a gentle 'was due'", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [checkIn("c1", "2026-11-13T09:00:00+08:00")],
      petId: "pet",
      now: NOW,
    });
    expect(nodes[1]).toMatchObject({
      state: "current",
      caption: "Was due Yesterday, 9:00 AM",
    });
  });

  it("makes the trophy current once every check-in is done", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [
        checkIn("c1", "2026-11-13T09:00:00+08:00", { trend: "better" }),
      ],
      petId: "pet",
      now: NOW,
    });
    expect(states(nodes)).toEqual([
      "start:done",
      "check-in:done",
      "trophy:current",
    ]);
  });

  it("tells two check-ins on one day apart by time", () => {
    const nodes = pathNodes({
      plan: PLAN,
      checkIns: [
        checkIn("a", "2026-11-15T09:00:00+08:00"),
        checkIn("b", "2026-11-15T18:00:00+08:00"),
      ],
      petId: "pet",
      now: NOW,
    });
    expect(nodes[1].label).toBe("Day 4, 9:00 AM");
    expect(nodes[2].label).toBe("Day 4, 6:00 PM");
  });

  it("links Started to the check that began the plan, when there is one", () => {
    const [start] = pathNodes({
      plan: { startedOn: "2026-11-12", sourceCheckId: "check-1" },
      checkIns: [],
      petId: "pet",
      now: NOW,
    });
    expect(start).toMatchObject({
      state: "done",
      caption: "Thu, Nov 12",
      href: "/check/check-1",
    });
  });

  it("lays out the demo plan", () => {
    const now = new Date();
    const recovery = createMockRecovery(now);
    const nodes = pathNodes({
      plan: recovery.plans[0],
      checkIns: recovery.checkIns,
      petId: "bantay",
      now,
    });
    expect(states(nodes)).toEqual([
      "start:done",
      "check-in:done",
      "check-in:current",
      "trophy:upcoming",
    ]);
  });
});

describe("pathOffset", () => {
  it("zigzags 0, 44, 70, 44, 0, -44, -70, -44 and repeats", () => {
    expect(Array.from({ length: 10 }, (_, index) => pathOffset(index))).toEqual(
      [0, 44, 70, 44, 0, -44, -70, -44, 0, 44],
    );
  });
});
