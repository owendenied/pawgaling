import { describe, expect, it } from "vitest";

import { claimReminder, remindersUrl } from "./deliver";
import { reminderEvents } from "./schedule";

const NOW = new Date("2026-10-29T16:00:00Z"); // midnight in Manila
const ID = "4e12a5d5-804a-4208-ae2c-7c6233e1e60c";

describe("reminderEvents", () => {
  it("makes one event per reminder due within 36 hours", () => {
    const events = reminderEvents(
      [
        { id: ID, dueAt: "2026-10-30T01:00:00+00:00" }, // 9:00 AM today
        { id: ID, dueAt: "2026-10-31T01:00:00+00:00" }, // 9:00 AM tomorrow
        { id: ID, dueAt: "2026-11-01T01:00:00+00:00" }, // too far
        { id: ID, dueAt: "2026-10-29T15:00:00+00:00" }, // already past
      ],
      NOW,
    );
    expect(events).toEqual([
      expect.objectContaining({
        name: "pawgaling/reminder.due",
        data: { reminderId: ID, dueAt: "2026-10-30T01:00:00+00:00" },
        id: `reminder-${ID}-${Date.parse("2026-10-30T01:00:00Z")}`,
      }),
      expect.objectContaining({
        data: { reminderId: ID, dueAt: "2026-10-31T01:00:00+00:00" },
      }),
    ]);
  });
});

describe("claimReminder", () => {
  it("skips a reminder more than 12 hours late without touching it", async () => {
    await expect(
      claimReminder(ID, "2026-10-28T01:00:00+00:00", NOW),
    ).resolves.toBeNull();
  });
});

describe("remindersUrl", () => {
  it("links to the pet's records on this site", () => {
    expect(remindersUrl(ID, "https://pawgaling.example")).toBe(
      `https://pawgaling.example/records?pet=${ID}`,
    );
  });

  it("links check-ins and doses to the pet's recovery", () => {
    expect(remindersUrl(ID, "https://pawgaling.example", "check_in")).toBe(
      `https://pawgaling.example/recovery/check-in?pet=${ID}`,
    );
    expect(remindersUrl(ID, "https://pawgaling.example", "medication")).toBe(
      `https://pawgaling.example/recovery?pet=${ID}`,
    );
  });
});
