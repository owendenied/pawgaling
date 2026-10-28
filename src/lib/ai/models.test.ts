import { describe, expect, it } from "vitest";

import {
  aiMode,
  dailyLimit,
  modelsFor,
  nearlyUsedUp,
  quotaDayStart,
} from "./models";

describe("aiMode", () => {
  it("is mock unless set to live", () => {
    expect(aiMode({})).toBe("mock");
    expect(aiMode({ AI_MODE: "mock" })).toBe("mock");
    expect(aiMode({ AI_MODE: "Live" })).toBe("mock");
    expect(aiMode({ AI_MODE: " live " })).toBe("live");
  });
});

describe("modelsFor", () => {
  it("reads the task's list in order, without blanks or repeats", () => {
    const env = { AI_MODELS_LIGHT: " model-a, model-b,,model-a " };
    expect(modelsFor("traits", env)).toEqual(["model-a", "model-b"]);
    expect(modelsFor("record_scan", env)).toEqual(["model-a", "model-b"]);
    expect(modelsFor("triage", env)).toEqual([]);
  });
});

describe("dailyLimit", () => {
  it("goes by model family, smallest when unknown", () => {
    expect(dailyLimit("gemma-4-31b-it")).toBe(14_400);
    expect(dailyLimit("gemini-3.5-flash-lite")).toBe(500);
    expect(dailyLimit("gemini-3.8-flash")).toBe(20);
    expect(dailyLimit("something-new")).toBe(20);
  });
});

describe("nearlyUsedUp", () => {
  const models = ["gemini-x-flash-lite", "gemini-y-flash-lite"];

  it("warns when under 10% of the day is left across the list", () => {
    expect(nearlyUsedUp(new Map([["gemini-x-flash-lite", 500]]), models)).toBe(
      false,
    );
    expect(
      nearlyUsedUp(
        new Map([
          ["gemini-x-flash-lite", 500],
          ["gemini-y-flash-lite", 401],
        ]),
        models,
      ),
    ).toBe(true);
  });
});

describe("quotaDayStart", () => {
  it("is midnight Pacific: 3 PM Manila before Nov 1, 2026", () => {
    // 10 AM in Manila on Oct 29 is still Oct 28 in California.
    expect(quotaDayStart(new Date("2026-10-29T10:00:00+08:00"))).toEqual(
      new Date("2026-10-28T15:00:00+08:00"),
    );
    expect(quotaDayStart(new Date("2026-10-29T15:00:00+08:00"))).toEqual(
      new Date("2026-10-29T15:00:00+08:00"),
    );
  });

  it("is 4 PM Manila once daylight saving time ends", () => {
    // Nov 1 itself began on daylight time; the clocks change at 2 AM.
    expect(quotaDayStart(new Date("2026-11-01T20:00:00+08:00"))).toEqual(
      new Date("2026-11-01T15:00:00+08:00"),
    );
    expect(quotaDayStart(new Date("2026-11-03T09:00:00+08:00"))).toEqual(
      new Date("2026-11-02T16:00:00+08:00"),
    );
  });
});
