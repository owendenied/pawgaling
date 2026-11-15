import { describe, expect, it } from "vitest";

import { greeting, manilaDayAndTime, skyAt } from "./time-of-day";

// Manila is UTC+8 all year, so these read as Manila times.
const manila = (time: string) => new Date(`2026-11-03T${time}:00+08:00`);

describe("skyAt", () => {
  it.each([
    ["05:30", "morning"],
    ["15:29", "morning"],
    ["15:30", "golden"],
    ["17:59", "golden"],
    ["18:00", "night"],
    ["00:00", "night"],
    ["05:29", "night"],
  ] as const)("shows the %s sky in Manila as %s", (time, sky) => {
    expect(skyAt(manila(time))).toBe(sky);
  });

  it("follows Manila, not the device", () => {
    // 11 PM in UTC is 7 AM the next day in Manila.
    expect(skyAt(new Date("2026-11-03T23:00:00Z"))).toBe("morning");
  });
});

describe("greeting", () => {
  it.each([
    ["05:00", "Magandang umaga"],
    ["11:59", "Magandang umaga"],
    ["12:00", "Magandang hapon"],
    ["17:59", "Magandang hapon"],
    ["18:00", "Magandang gabi"],
    ["04:59", "Magandang gabi"],
  ] as const)("at %s says %s", (time, words) => {
    expect(greeting(manila(time), null)).toBe(words);
  });

  it("adds the owner's first name when there is one", () => {
    expect(greeting(manila("16:00"), "Kier")).toBe("Magandang hapon, Kier");
  });

  it.each([
    ["05:00", "Good morning"],
    ["12:00", "Good afternoon"],
    ["18:00", "Good evening"],
    ["04:59", "Good evening"],
  ] as const)("at %s says %s with Filipino touches off", (time, words) => {
    expect(greeting(manila(time), null, "english")).toBe(words);
  });

  it("keeps the name in plain English too", () => {
    expect(greeting(manila("16:00"), "Kier", "english")).toBe(
      "Good afternoon, Kier",
    );
  });
});

describe("manilaDayAndTime", () => {
  it("names the day and time in Manila", () => {
    expect(manilaDayAndTime(manila("17:42"))).toBe(
      "Tuesday · 5:42 PM in Manila",
    );
  });
});
