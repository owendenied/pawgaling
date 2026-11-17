import { describe, expect, it } from "vitest";

import { healingProgress } from "./healing";

const plan = { startedOn: "2026-11-14" };
// Check-ins on days 2, 3 and 5 of the plan, at 9:00 AM Manila time.
const checkIns = [
  { dueAt: "2026-11-15T01:00:00Z" },
  { dueAt: "2026-11-18T01:00:00Z" },
  { dueAt: "2026-11-16T01:00:00Z" },
];
const at = (day: string) => new Date(`${day}T10:00:00+08:00`);

describe("healingProgress", () => {
  it("runs from the plan's start to its last check-in", () => {
    expect(healingProgress(plan, checkIns, at("2026-11-14"))).toBe(0);
    expect(healingProgress(plan, checkIns, at("2026-11-16"))).toBe(0.5);
    expect(healingProgress(plan, checkIns, at("2026-11-18"))).toBe(1);
  });

  it("stays within 0 and 1", () => {
    expect(healingProgress(plan, checkIns, at("2026-11-12"))).toBe(0);
    expect(healingProgress(plan, checkIns, at("2026-11-25"))).toBe(1);
  });

  it("is 0 without a plan or a schedule", () => {
    expect(healingProgress(null, checkIns, at("2026-11-16"))).toBe(0);
    expect(healingProgress(plan, [], at("2026-11-16"))).toBe(0);
  });
});
