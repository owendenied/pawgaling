import { describe, expect, it } from "vitest";

import type { SummaryRecovery, VetSummary } from "@/lib/types/summary";

import { checkInWords, latestCheckIn, nextDueRecord } from "./summary-words";

const record = (
  name: string,
  nextDueOn: string | null,
): VetSummary["records"][number] => ({
  kind: "vaccine",
  name,
  givenOn: "2026-01-01",
  nextDueOn,
});

describe("nextDueRecord", () => {
  it("picks the earliest due date, so an overdue record comes first", () => {
    const due = nextDueRecord([
      record("Anti-rabies", "2027-04-13"),
      record("Deworming", "2026-10-01"),
      record("Vet visit", null),
    ]);
    expect(due?.name).toBe("Deworming");
  });

  it("is null when no record has a due date", () => {
    expect(nextDueRecord([record("Vet visit", null)])).toBeNull();
    expect(nextDueRecord([])).toBeNull();
  });
});

describe("latestCheckIn", () => {
  const plan = (checkIns: SummaryRecovery["checkIns"]): SummaryRecovery => ({
    title: "Limping",
    status: "active",
    urgency: "monitor",
    startedOn: "2026-10-28",
    endedOn: null,
    checkIns,
    medications: [],
  });

  it("finds the most recent check-in, whatever the order", () => {
    const latest = latestCheckIn(
      plan([
        {
          at: "2026-10-30T08:00:00+08:00",
          trend: "better",
          eating: null,
          energy: null,
        },
        {
          at: "2026-10-29T08:00:00+08:00",
          trend: "worse",
          eating: null,
          energy: null,
        },
      ]),
    );
    expect(latest && checkInWords(latest)).toBe("better");
  });

  it("is null before the first check-in", () => {
    expect(latestCheckIn(plan([]))).toBeNull();
  });
});
