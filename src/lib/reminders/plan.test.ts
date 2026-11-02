import { describe, expect, it } from "vitest";

import type { HealthRecord, Reminder } from "@/lib/types/records";

import { diffReminders, oneYearAfter, planReminders } from "./plan";

// 10:00 AM in Manila on Oct 29, 2026.
const NOW = new Date("2026-10-29T10:00:00+08:00");

let next = 0;
function record(overrides: Partial<HealthRecord>): HealthRecord {
  next += 1;
  return {
    id: `00000000-0000-4000-8000-${String(next).padStart(12, "0")}`,
    petId: "29796ee1-c4ff-44dd-901a-e78f7420ad09",
    kind: "vaccine",
    name: "Anti-rabies",
    givenOn: "2026-03-14",
    nextDueOn: "2027-03-14",
    source: "manual",
    sourceImagePath: null,
    ...overrides,
  };
}

describe("planReminders", () => {
  it("reminds 7 days before and on the day, at 9:00 AM Manila", () => {
    const rabies = record({});
    expect(planReminders("Bantay", [rabies], NOW)).toEqual([
      {
        healthRecordId: rabies.id,
        kind: "vaccine",
        title: "Bantay's Anti-rabies vaccine is due in a week",
        dueAt: "2027-03-07T09:00:00+08:00",
      },
      {
        healthRecordId: rabies.id,
        kind: "vaccine",
        title: "Bantay's Anti-rabies vaccine is due today",
        dueAt: "2027-03-14T09:00:00+08:00",
      },
    ]);
  });

  it("skips reminders whose time has passed", () => {
    // Due in 3 days: the week-before reminder is already gone.
    const soon = planReminders(
      "Bantay",
      [record({ nextDueOn: "2026-11-01" })],
      NOW,
    );
    expect(soon.map((r) => r.dueAt)).toEqual(["2026-11-01T09:00:00+08:00"]);
    // Due today, after 9:00 AM: nothing left to send.
    expect(
      planReminders("Bantay", [record({ nextDueOn: "2026-10-29" })], NOW),
    ).toEqual([]);
  });

  it("follows only the latest record of each vaccine", () => {
    const old = record({ givenOn: "2025-03-14", nextDueOn: "2026-11-30" });
    const latest = record({
      name: "anti rabies",
      givenOn: "2026-10-01",
      nextDueOn: "2027-10-01",
    });
    const planned = planReminders("Bantay", [old, latest], NOW);
    expect(new Set(planned.map((r) => r.healthRecordId))).toEqual(
      new Set([latest.id]),
    );
  });

  it("keeps different vaccines and dewormings apart", () => {
    const planned = planReminders(
      "Mingming",
      [
        record({ name: "FVRCP (3-in-1)" }),
        record({
          kind: "deworming",
          name: "Deworming",
          nextDueOn: "2026-12-01",
        }),
        record({
          kind: "deworming",
          name: "Dewormer X",
          nextDueOn: "2026-12-15",
        }),
      ],
      NOW,
    );
    expect(planned.map((r) => r.title)).toEqual([
      "Mingming's deworming is due in a week",
      "Mingming's deworming is due today",
      "Mingming's deworming (Dewormer X) is due in a week",
      "Mingming's deworming (Dewormer X) is due today",
      "Mingming's FVRCP (3-in-1) vaccine is due in a week",
      "Mingming's FVRCP (3-in-1) vaccine is due today",
    ]);
  });

  it("doesn't remind for records without a next due date", () => {
    expect(planReminders("Bantay", [record({ nextDueOn: null })], NOW)).toEqual(
      [],
    );
  });

  it("sets a yearly wellness visit from the latest vet visit", () => {
    const visit = record({
      kind: "vet_visit",
      name: "Check-up",
      givenOn: "2026-02-10",
      nextDueOn: null,
    });
    const older = record({
      kind: "vet_visit",
      name: "Yearly wellness visit",
      givenOn: "2025-02-01",
      nextDueOn: null,
    });
    expect(planReminders("Bantay", [older, visit], NOW)).toEqual([
      {
        healthRecordId: visit.id,
        kind: "wellness_visit",
        title: "Bantay's yearly wellness visit is due in a week",
        dueAt: "2027-02-03T09:00:00+08:00",
      },
      {
        healthRecordId: visit.id,
        kind: "wellness_visit",
        title: "Bantay's yearly wellness visit is due today",
        dueAt: "2027-02-10T09:00:00+08:00",
      },
    ]);
  });

  it("uses the next visit the vet set, when there is one", () => {
    const [first] = planReminders(
      "Bantay",
      [
        record({
          kind: "vet_visit",
          name: "Follow-up",
          nextDueOn: "2026-11-20",
        }),
      ],
      NOW,
    );
    expect(first).toMatchObject({
      kind: "wellness_visit",
      title: "Bantay's next vet visit is due in a week",
      dueAt: "2026-11-13T09:00:00+08:00",
    });
  });

  it("keeps titles within 120 characters", () => {
    const [first] = planReminders(
      "A".repeat(40),
      [record({ name: "B".repeat(80) })],
      NOW,
    );
    expect(first.title.length).toBeLessThanOrEqual(120);
  });
});

describe("oneYearAfter", () => {
  it("moves Feb 29 to Feb 28", () => {
    expect(oneYearAfter("2028-02-29")).toBe("2029-02-28");
    expect(oneYearAfter("2026-10-29")).toBe("2027-10-29");
  });
});

describe("diffReminders", () => {
  const rabies = record({});
  const [weekBefore, onTheDay] = planReminders("Bantay", [rabies], NOW);
  function saved(
    overrides: Partial<Reminder> & Pick<Reminder, "id">,
  ): Reminder {
    return {
      petId: rabies.petId,
      healthRecordId: rabies.id,
      kind: "vaccine",
      title: weekBefore.title,
      // As Postgres returns it: the same moment, in UTC.
      dueAt: "2027-03-07T01:00:00+00:00",
      channels: ["email"],
      sentAt: null,
      ...overrides,
    };
  }
  const ID = "4e12a5d5-804a-4208-ae2c-7c6233e1e60c";

  it("adds what isn't saved and keeps what is", () => {
    expect(
      diffReminders([saved({ id: ID })], [weekBefore, onTheDay], ["email"]),
    ).toEqual({ insert: [onTheDay], update: [], remove: [] });
  });

  it("updates an unsent reminder whose title or channels changed", () => {
    expect(
      diffReminders(
        [saved({ id: ID, title: "Old title" })],
        [weekBefore],
        ["email", "push"],
      ).update,
    ).toEqual([{ ...weekBefore, id: ID }]);
  });

  it("removes unsent reminders the records no longer call for", () => {
    expect(diffReminders([saved({ id: ID })], [], ["email"]).remove).toEqual([
      ID,
    ]);
  });

  it("never touches a reminder that was sent", () => {
    const sent = saved({
      id: ID,
      title: "Old title",
      sentAt: "2027-03-07T01:00:05+00:00",
    });
    expect(diffReminders([sent], [weekBefore], ["email"])).toEqual({
      insert: [],
      update: [],
      remove: [],
    });
    expect(diffReminders([sent], [], ["email"]).remove).toEqual([]);
  });
});
