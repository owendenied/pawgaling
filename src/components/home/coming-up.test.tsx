import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Reminder } from "@/lib/types/records";

import { ComingUp } from "./coming-up";

const NOW = new Date("2026-11-04T10:00:00+08:00");

function reminder(id: string, title: string, dueAt: string): Reminder {
  return {
    id,
    petId: "pet-1",
    healthRecordId: null,
    kind: "vaccine",
    title,
    dueAt,
    channels: ["email"],
    sentAt: null,
  };
}

const REMINDERS = [
  reminder("r1", "Anti-rabies shot is due", "2026-11-11T09:00:00+08:00"),
  reminder("r2", "Yearly wellness visit", "2026-11-18T09:00:00+08:00"),
  reminder("r3", "Deworming is due", "2026-12-14T09:00:00+08:00"),
];

describe("ComingUp", () => {
  it("is called Coming up, since it lists future reminders", () => {
    render(
      <ComingUp reminders={REMINDERS} petId="pet-1" phoneRows={1} now={NOW} />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Coming up" }),
    ).toBeDefined();
    expect(screen.queryByText("Today")).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "See all records" })
        .getAttribute("href"),
    ).toBe("/records?pet=pet-1");
  });

  it("keeps rows past the phone's limit for larger screens only", () => {
    render(
      <ComingUp reminders={REMINDERS} petId="pet-1" phoneRows={1} now={NOW} />,
    );

    const [first, second] = screen.getAllByRole("listitem");
    expect(first.className).not.toContain("hidden");
    expect(second.className).toContain("hidden md:block");
  });

  it("shows only the next two; the rest are in Records", () => {
    render(
      <ComingUp reminders={REMINDERS} petId="pet-1" phoneRows={1} now={NOW} />,
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText("Deworming is due")).toBeNull();
  });

  it("says when nothing is due", () => {
    render(<ComingUp reminders={[]} petId="pet-1" phoneRows={1} now={NOW} />);

    expect(screen.getByText("Nothing due soon.")).toBeDefined();
  });
});
