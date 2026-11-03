import { describe, expect, it } from "vitest";

import { createMockData, MOCK_IDS } from "@/lib/mock";

import { checkedOn, homeActions, homeStatus, statusUrgency } from "./status";

const now = new Date("2026-11-03T17:00:00+08:00");
const data = createMockData(now);
const plan = data.plans.find((item) => item.id === MOCK_IDS.plans.bantayLimp);
const checksFor = (petId: string) =>
  data.checks.filter((check) => check.petId === petId);

describe("homeStatus", () => {
  it("leads with an active recovery plan", () => {
    const status = homeStatus(
      { plan: plan ?? null, nextCheckIn: null, checks: [] },
      now,
    );
    expect(status.kind).toBe("recovering");
    expect(statusUrgency(status)).toBe(plan?.urgency);
  });

  it("nudges gently when the next check-in has passed", () => {
    const due = new Date(now.getTime() - 3_600_000).toISOString();
    const checkIn = data.checkIns[0];
    const status = homeStatus(
      {
        plan: plan ?? null,
        nextCheckIn: { ...checkIn, dueAt: due, completedAt: null },
        checks: [],
      },
      now,
    );
    expect(status).toMatchObject({ kind: "recovering", missed: true });
  });

  it("shows a recent check when there's no plan", () => {
    const status = homeStatus(
      {
        plan: null,
        nextCheckIn: null,
        checks: checksFor(MOCK_IDS.pets.bantay),
      },
      now,
    );
    expect(status.kind).toBe("check");
    expect(statusUrgency(status)).not.toBeNull();
  });

  it("is calm without a plan or a recent check, and remembers the last check", () => {
    const later = new Date(now.getTime() + 30 * 24 * 3_600_000);
    const status = homeStatus(
      {
        plan: null,
        nextCheckIn: null,
        checks: checksFor(MOCK_IDS.pets.mingming),
      },
      later,
    );
    expect(status.kind).toBe("calm");
    expect(statusUrgency(status)).toBeNull();
    if (status.kind === "calm") {
      expect(status.lastCheck?.id).toBe(MOCK_IDS.checks.mingmingSneeze);
    }
  });
});

describe("homeActions", () => {
  const petId = MOCK_IDS.pets.bantay;

  it("offers a new check on a calm day", () => {
    const actions = homeActions({ kind: "calm", lastCheck: null }, petId, now);
    expect(actions.primary).toEqual({
      href: `/check?pet=${petId}`,
      label: "Start a check",
    });
  });

  it("leads to the recovery plan, or to the check-in once it's time", () => {
    const checkIn = data.checkIns[0];
    const later = homeActions(
      {
        kind: "recovering",
        plan: plan!,
        nextCheckIn: { ...checkIn, dueAt: "2026-11-04T09:00:00+08:00" },
        missed: false,
      },
      petId,
      now,
    );
    expect(later.primary.label).toBe("Open the recovery plan");

    const due = homeActions(
      {
        kind: "recovering",
        plan: plan!,
        nextCheckIn: { ...checkIn, dueAt: "2026-11-03T09:00:00+08:00" },
        missed: true,
      },
      petId,
      now,
    );
    expect(due.primary).toEqual({
      href: `/recovery/check-in?pet=${petId}`,
      label: "Do the check-in",
    });
    expect(due.secondary.label).toBe("Open the recovery plan");
  });

  it("leads to a recent check's result", () => {
    const check = checksFor(petId)[0];
    const actions = homeActions(
      { kind: "check", check, urgency: "see_vet_soon" },
      petId,
      now,
    );
    expect(actions.primary.href).toBe(`/check/${check.id}`);
  });
});

describe("checkedOn", () => {
  it("names the day the way people say it", () => {
    expect(checkedOn("2026-11-03T08:00:00+08:00", now)).toBe("today");
    expect(checkedOn("2026-11-02T08:00:00+08:00", now)).toBe("yesterday");
    expect(checkedOn("2026-10-21T08:00:00+08:00", now)).toBe("Wed, Oct 21");
  });
});
