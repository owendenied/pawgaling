import { describe, expect, it } from "vitest";

import { cleanRecordScan, mockRecordScan } from "./record-scan";

const TODAY = "2026-10-29";

function line(
  overrides: Partial<{
    name: string;
    givenOn: string | null;
    nextDueOn: string | null;
  }> = {},
) {
  return {
    kind: "vaccine" as const,
    name: "Anti-rabies",
    givenOn: "2026-03-14",
    nextDueOn: "2027-03-14",
    ...overrides,
  };
}

describe("cleanRecordScan", () => {
  it("keeps a clean line as it is", () => {
    expect(
      cleanRecordScan({ items: [line()], partlyUnreadable: false }, TODAY),
    ).toEqual({ items: [line()], partlyUnreadable: false });
  });

  it("takes amounts out of names", () => {
    const { items } = cleanRecordScan(
      {
        items: [
          line({ name: "Deworming 1 tab" }),
          line({ name: "5-in-1 (DHPPiL) - 1 mL" }),
          line({ name: "Anti-rabies 2.5ml" }),
        ],
        partlyUnreadable: false,
      },
      TODAY,
    );
    expect(items.map((item) => item.name)).toEqual([
      "Deworming",
      "5-in-1 (DHPPiL)",
      "Anti-rabies",
    ]);
  });

  it("drops dates that aren't real and marks the card partly unreadable", () => {
    const scan = cleanRecordScan(
      {
        items: [line({ givenOn: "03/14/2026", nextDueOn: "2027-02-30" })],
        partlyUnreadable: false,
      },
      TODAY,
    );
    expect(scan.items[0]).toMatchObject({ givenOn: null, nextDueOn: null });
    expect(scan.partlyUnreadable).toBe(true);
  });

  it("drops a date given in the future and a due date before it", () => {
    const scan = cleanRecordScan(
      {
        items: [
          line({ givenOn: "2026-11-02", nextDueOn: null }),
          line({ givenOn: "2026-03-14", nextDueOn: "2025-03-14" }),
        ],
        partlyUnreadable: false,
      },
      TODAY,
    );
    expect(scan.items[0].givenOn).toBeNull();
    expect(scan.items[1]).toMatchObject({
      givenOn: "2026-03-14",
      nextDueOn: null,
    });
    expect(scan.partlyUnreadable).toBe(true);
  });

  it("leaves dates the card didn't have as null without a warning", () => {
    expect(
      cleanRecordScan(
        { items: [line({ nextDueOn: null })], partlyUnreadable: false },
        TODAY,
      ).partlyUnreadable,
    ).toBe(false);
  });

  it("drops lines without a name", () => {
    const scan = cleanRecordScan(
      { items: [line({ name: " 2 ml " }), line()], partlyUnreadable: false },
      TODAY,
    );
    expect(scan.items).toHaveLength(1);
    expect(scan.partlyUnreadable).toBe(true);
  });

  it("cuts long names to 80 characters", () => {
    const { items } = cleanRecordScan(
      { items: [line({ name: "x".repeat(120) })], partlyUnreadable: false },
      TODAY,
    );
    expect(items[0].name).toHaveLength(80);
  });
});

describe("mockRecordScan", () => {
  it("gives the recorded card, which cleans without changes", () => {
    const output = mockRecordScan();
    expect(cleanRecordScan(output, TODAY)).toEqual(output);
  });
});
