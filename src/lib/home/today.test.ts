import { describe, expect, it } from "vitest";

import type { CheckIn, Medication } from "@/lib/types/recovery";

import { todayQuests } from "./today";

const NOW = new Date("2026-11-14T15:00:00+08:00");

const MEDICINE: Medication = {
  id: "med-1",
  planId: "plan-1",
  name: "Prescribed medicine",
  instructions: "As on the label",
  doseTimes: ["08:00", "20:00"],
  startOn: "2026-11-10",
  endOn: "2026-11-20",
};

function checkIn(id: string, dueAt: string, completedAt: string | null) {
  return {
    id,
    planId: "plan-1",
    dueAt,
    completedAt,
    answers: null,
    notes: null,
    media: [],
    result: null,
  } satisfies CheckIn;
}

describe("todayQuests", () => {
  it("is empty on a day with nothing due", () => {
    expect(
      todayQuests(
        {
          medications: [{ ...MEDICINE, endOn: "2026-11-13" }],
          doseLogs: [],
          checkIns: [checkIn("c1", "2026-11-15T09:00:00+08:00", null)],
        },
        "pet-1",
        NOW,
      ),
    ).toEqual([]);
  });

  it("counts today's doses of each medicine", () => {
    const [quest] = todayQuests(
      {
        medications: [MEDICINE],
        doseLogs: [
          {
            id: "l1",
            medicationId: "med-1",
            scheduledFor: "2026-11-14T08:00:00+08:00",
            givenAt: "2026-11-14T08:10:00+08:00",
          },
          {
            id: "l0",
            medicationId: "med-1",
            scheduledFor: "2026-11-13T20:00:00+08:00",
            givenAt: "2026-11-13T20:10:00+08:00",
          },
        ],
        checkIns: [],
      },
      "pet-1",
      NOW,
    );
    expect(quest).toMatchObject({
      kind: "dose",
      label: "Prescribed medicine",
      done: 1,
      total: 2,
      href: "/recovery?pet=pet-1",
    });
  });

  it("lists today's check-in, ticked once it's done", () => {
    const due = todayQuests(
      {
        medications: [],
        doseLogs: [],
        checkIns: [checkIn("c1", "2026-11-14T18:00:00+08:00", null)],
      },
      "pet-1",
      NOW,
    );
    expect(due).toEqual([
      expect.objectContaining({
        kind: "check-in",
        done: 0,
        total: 1,
        note: "Due 6:00 PM",
        href: "/recovery/check-in?pet=pet-1",
      }),
    ]);

    const done = todayQuests(
      {
        medications: [],
        doseLogs: [],
        checkIns: [
          checkIn(
            "c1",
            "2026-11-14T09:00:00+08:00",
            "2026-11-14T09:30:00+08:00",
          ),
        ],
      },
      "pet-1",
      NOW,
    );
    expect(done[0]).toMatchObject({ done: 1, note: null });
  });

  it("keeps a missed check-in as today's thing to do", () => {
    const [quest] = todayQuests(
      {
        medications: [],
        doseLogs: [],
        checkIns: [
          checkIn("c1", "2026-11-13T09:00:00+08:00", null),
          checkIn("c2", "2026-11-16T09:00:00+08:00", null),
        ],
      },
      "pet-1",
      NOW,
    );
    expect(quest).toMatchObject({ id: "c1", note: "Was due yesterday" });
  });
});
