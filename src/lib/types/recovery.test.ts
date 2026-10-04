import { describe, expect, it } from "vitest";

import { checkInStatus, type CheckIn } from "./recovery";

describe("checkInStatus", () => {
  const checkIn: CheckIn = {
    id: "e38743a1-aea5-4dcc-958c-23e5a68422c3",
    planId: "5b5fd270-e0fe-48da-9171-d40cbe0fc046",
    dueAt: "2026-10-05T09:00:00+08:00",
    completedAt: null,
    answers: null,
    notes: null,
    media: [],
    result: null,
  };

  it("is upcoming before its due time and missed after it", () => {
    expect(checkInStatus(checkIn, new Date("2026-10-05T08:59:00+08:00"))).toBe(
      "upcoming",
    );
    expect(checkInStatus(checkIn, new Date("2026-10-05T09:01:00+08:00"))).toBe(
      "missed",
    );
  });

  it("is done once completed, even if late", () => {
    const done = { ...checkIn, completedAt: "2026-10-05T11:00:00+08:00" };
    expect(checkInStatus(done, new Date("2026-10-06T00:00:00+08:00"))).toBe(
      "done",
    );
  });
});
