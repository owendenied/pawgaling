import { describe, expect, it } from "vitest";

import { journalEntries } from "./journal";
import { createMockData, MOCK_IDS } from "./mock";

const data = createMockData(new Date("2026-10-04T02:00:00Z"));

describe("journalEntries", () => {
  it("collects a pet's checks, recovery, check-ins and records, newest first", () => {
    const entries = journalEntries(data, MOCK_IDS.pets.bantay);
    const kinds = new Set(entries.map((entry) => entry.kind));
    expect(kinds).toEqual(new Set(["check", "recovery", "check-in", "record"]));

    const times = entries.map((entry) => entry.at);
    expect(times).toEqual([...times].sort().reverse());
    expect(entries[0]).toMatchObject({
      kind: "check-in",
      title: "Check-in: better",
    });
  });

  it("only includes the pet's own entries", () => {
    const entries = journalEntries(data, MOCK_IDS.pets.mingming);
    expect(entries.some((entry) => entry.kind === "recovery")).toBe(false);
    expect(
      entries.some((entry) => entry.id === MOCK_IDS.checks.bantayLimp),
    ).toBe(false);
  });

  it("adds a Galing entry when a plan ends in recovery", () => {
    const plans = data.plans.map((plan) => ({
      ...plan,
      status: "recovered" as const,
      endedOn: "2026-10-04",
    }));
    const entries = journalEntries({ ...data, plans }, MOCK_IDS.pets.bantay);
    expect(entries[0]).toMatchObject({
      kind: "recovered",
      title: "Galing! All better",
      text: "Limping, back left leg",
    });
  });

  it("titles a finished recovery in plain English when touches are off", () => {
    const plans = data.plans.map((plan) => ({
      ...plan,
      status: "recovered" as const,
      endedOn: "2026-10-04",
    }));
    const entries = journalEntries(
      { ...data, plans },
      MOCK_IDS.pets.bantay,
      "english",
    );
    expect(entries[0]).toMatchObject({
      kind: "recovered",
      title: "All better!",
    });
  });
});
