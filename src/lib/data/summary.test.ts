import { describe, expect, it } from "vitest";

import { manilaDate } from "@/lib/mock/dates";

import { datedSampleSummary } from "./summary";

describe("datedSampleSummary", () => {
  it("dates the recorded timeline like the sample data", () => {
    const now = new Date("2026-11-23T10:00:00+08:00");
    const { timeline, model, edited } = datedSampleSummary(now);
    // The sample limp check is two days ago; the recording keeps its
    // spacing (the check-in a day later).
    expect(timeline.map((item) => item.date)).toEqual([
      manilaDate(now, -2),
      manilaDate(now, -2),
      manilaDate(now, -1),
    ]);
    expect({ model, edited }).toEqual({ model: "sample", edited: false });
  });
});
