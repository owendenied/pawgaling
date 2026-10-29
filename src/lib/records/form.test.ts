import { describe, expect, it } from "vitest";

import {
  emptyRecordForm,
  recordFormFrom,
  recordFormProblems,
  recordFromForm,
  type RecordForm,
} from "./form";

const TODAY = "2026-10-29";
const FILLED: RecordForm = {
  kind: "vaccine",
  name: "  Anti-rabies ",
  givenOn: "2026-03-14",
  nextDueOn: "2027-03-14",
};

describe("recordFromForm", () => {
  it("trims the name and keeps the dates", () => {
    expect(recordFromForm(FILLED, TODAY)).toEqual({
      kind: "vaccine",
      name: "Anti-rabies",
      givenOn: "2026-03-14",
      nextDueOn: "2027-03-14",
    });
  });

  it("saves an empty next due date as null", () => {
    expect(recordFromForm({ ...FILLED, nextDueOn: "" }, TODAY)?.nextDueOn).toBe(
      null,
    );
  });

  it("waits for a kind, a name and the date given", () => {
    expect(recordFromForm(emptyRecordForm("vaccine"), TODAY)).toBeNull();
    expect(recordFromForm({ ...FILLED, kind: null }, TODAY)).toBeNull();
    expect(recordFromForm({ ...FILLED, name: "   " }, TODAY)).toBeNull();
    expect(recordFromForm({ ...FILLED, givenOn: "" }, TODAY)).toBeNull();
  });

  it("accepts a record given today, due the same day", () => {
    expect(
      recordFromForm({ ...FILLED, givenOn: TODAY, nextDueOn: TODAY }, TODAY),
    ).not.toBeNull();
  });

  it("refuses a date given in the future", () => {
    const form = { ...FILLED, givenOn: "2026-10-30", nextDueOn: "" };
    expect(recordFromForm(form, TODAY)).toBeNull();
    expect(recordFormProblems(form, TODAY).givenOn).toMatch(/future/);
  });

  it("refuses a next due date before the date given", () => {
    const form = { ...FILLED, nextDueOn: "2026-03-13" };
    expect(recordFromForm(form, TODAY)).toBeNull();
    expect(recordFormProblems(form, TODAY).nextDueOn).toMatch(/before/);
  });
});

describe("recordFormProblems", () => {
  it("doesn't complain about fields not filled in yet", () => {
    expect(recordFormProblems(emptyRecordForm(), TODAY)).toEqual({});
    expect(
      recordFormProblems(
        { ...FILLED, givenOn: "", nextDueOn: "2026-01-01" },
        TODAY,
      ),
    ).toEqual({});
  });
});

describe("recordFormFrom", () => {
  it("fills the form from a saved record", () => {
    expect(
      recordFormFrom({
        id: "4e12a5d5-804a-4208-ae2c-7c6233e1e60c",
        petId: "29796ee1-c4ff-44dd-901a-e78f7420ad09",
        kind: "deworming",
        name: "Deworming",
        givenOn: "2026-08-02",
        nextDueOn: null,
        source: "manual",
        sourceImagePath: null,
      }),
    ).toEqual({
      kind: "deworming",
      name: "Deworming",
      givenOn: "2026-08-02",
      nextDueOn: "",
    });
  });
});
