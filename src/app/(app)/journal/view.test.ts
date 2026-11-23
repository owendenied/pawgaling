import { describe, expect, it } from "vitest";

import type { JournalEntry } from "@/lib/journal";
import type { SymptomCheck } from "@/lib/types/check";

import { byMonth, journalFilter, journalItems } from "./view";

function entry(
  id: string,
  kind: JournalEntry["kind"],
  at: string,
): JournalEntry {
  return {
    id,
    kind,
    at,
    title: id,
    text: "",
    urgency: null,
    hasMedia: false,
  };
}

const ENTRIES = [
  entry("check-1", "check", "2026-11-12T09:00:00+08:00"),
  entry("plan-1", "recovery", "2026-11-12"),
  entry("record-1", "record", "2026-09-15"),
];

// Only the fields journalItems reads. A plan dated Nov 12 counts from
// Manila noon, so it sorts above that morning's check.
const unfinished = {
  id: "check-2",
  createdAt: "2026-11-13T10:00:00+08:00",
  media: [],
  result: null,
} as unknown as SymptomCheck;
const finished = {
  id: "check-1",
  createdAt: "2026-11-12T09:00:00+08:00",
  media: [],
  result: {},
} as unknown as SymptomCheck;

describe("journalFilter", () => {
  it("reads the show parameter, or shows everything", () => {
    expect(journalFilter("checks")).toBe("checks");
    expect(journalFilter("records")).toBe("records");
    expect(journalFilter(undefined)).toBe("all");
    expect(journalFilter("nonsense")).toBe("all");
    expect(journalFilter(["checks", "records"])).toBe("all");
  });
});

describe("journalItems", () => {
  it("lists unfinished checks with the finished ones, to open again", () => {
    const items = journalItems(ENTRIES, [unfinished, finished], "checks");
    expect(items.map((item) => item.id)).toEqual(["check-2", "check-1"]);
    expect(items[0]).toMatchObject({
      unfinished: true,
      href: "/check/check-2",
      text: "Not finished yet. Open it to try again.",
    });
    expect(items[1]).toMatchObject({
      unfinished: false,
      href: "/check/check-1",
    });
  });

  it("opens check-ins and records, but not a plan's start", () => {
    const items = journalItems(
      [
        ...ENTRIES,
        entry("check-in-1", "check-in", "2026-11-13T09:00:00+08:00"),
      ],
      [finished],
      "all",
    );
    const href = (id: string) => items.find((item) => item.id === id)?.href;
    expect(href("check-in-1")).toBe("/recovery/check-in/check-in-1");
    expect(href("record-1")).toBe("/records/record-1/edit");
    expect(href("plan-1")).toBeNull();
  });

  it("filters recovery and records, newest first", () => {
    expect(
      journalItems(ENTRIES, [finished], "recovery").map((item) => item.id),
    ).toEqual(["plan-1"]);
    expect(
      journalItems(ENTRIES, [finished], "records").map((item) => item.id),
    ).toEqual(["record-1"]);
    expect(
      journalItems(ENTRIES, [unfinished, finished], "all").map((i) => i.id),
    ).toEqual(["check-2", "plan-1", "check-1", "record-1"]);
  });
});

describe("byMonth", () => {
  it("groups by Manila month, keeping the order", () => {
    const groups = byMonth([
      { at: "2026-11-01T01:00:00+08:00" },
      // Oct 31, 11 PM in UTC is already Nov 1 in Manila.
      { at: "2026-10-31T23:00:00Z" },
      { at: "2026-10-31" },
      { at: "2026-09-15" },
    ]);
    expect(groups.map((group) => [group.month, group.items.length])).toEqual([
      ["November 2026", 2],
      ["October 2026", 1],
      ["September 2026", 1],
    ]);
  });
});
