import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Quest } from "@/lib/home/today";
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

const DOSE: Quest = {
  id: "q1",
  kind: "dose",
  label: "Prescribed medicine",
  done: 0,
  total: 1,
  note: null,
  href: "/recovery?pet=pet-1",
};

const props = { petId: "pet-1", petName: "Bantay", phoneRows: 1, now: NOW };

describe("ComingUp", () => {
  it("is called Coming up when it lists only future reminders", () => {
    render(<ComingUp reminders={REMINDERS} {...props} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Coming up" }),
    ).toBeDefined();
    expect(screen.queryByText(/Today/)).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "See all records" })
        .getAttribute("href"),
    ).toBe("/records?pet=pet-1");
  });

  it("puts today's quests first, under one heading with the reminders", () => {
    render(<ComingUp quests={[DOSE]} reminders={REMINDERS} {...props} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Today and coming up" }),
    ).toBeDefined();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    const [first, second] = screen.getAllByRole("listitem");
    expect(first.textContent).toContain("Prescribed medicine");
    expect(first.textContent).toContain("0 of 1 given");
    expect(second.textContent).toContain("Anti-rabies shot is due");
  });

  it("keeps reminders past the phone's limit for larger screens only", () => {
    render(<ComingUp reminders={REMINDERS} {...props} />);

    const [first, second] = screen.getAllByRole("listitem");
    expect(first.className).not.toContain("hidden");
    expect(second.className).toContain("hidden md:block");
  });

  it("always shows today's quests on a phone", () => {
    const { container } = render(
      <ComingUp
        quests={[DOSE]}
        reminders={REMINDERS}
        {...props}
        phoneRows={0}
      />,
    );

    expect(container.querySelector("section")?.className).not.toContain(
      "hidden",
    );
    const [quest, reminderRow] = screen.getAllByRole("listitem");
    expect(quest.className).not.toContain("hidden");
    expect(reminderRow.className).toContain("hidden md:block");
  });

  it("leaves a phone's sheet alone when there's nothing for it to show", () => {
    const { container } = render(
      <ComingUp reminders={REMINDERS} {...props} phoneRows={0} />,
    );
    expect(container.querySelector("section")?.className).toContain(
      "hidden md:block",
    );
  });

  it("shows only the next two reminders; the rest are in Records", () => {
    render(<ComingUp reminders={REMINDERS} {...props} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText("Deworming is due")).toBeNull();
  });

  it("says so by name when the pet has no reminders", () => {
    render(<ComingUp reminders={[]} {...props} />);

    expect(
      screen.getByText("No reminders for Bantay yet. Add a record to get one."),
    ).toBeDefined();
  });
});
