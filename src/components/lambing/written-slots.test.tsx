import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(app)/summary/[id]/actions", () => ({
  draftWrittenSummary: vi.fn(),
  removeWrittenSummary: vi.fn(),
  saveWrittenSummary: vi.fn(),
}));

import type { SummaryWritten } from "@/lib/types/summary";

import { LambingProvider } from "./look-context";
import { WrittenEditing, WrittenQuestions, WrittenTop } from "./written-slots";

const WRITTEN: SummaryWritten = {
  overview: "Bantay has been limping on his back left leg.",
  timeline: [{ date: "2026-12-01", event: "Started limping" }],
  questionsForVet: ["When should we come back?"],
  model: "mock",
  edited: false,
};

function renderSlots(written: SummaryWritten | null) {
  return render(
    <LambingProvider pets={[]} faces={[]}>
      <WrittenEditing>
        <WrittenTop summaryId="s1" written={written} preparedYear={2026} />
        <WrittenQuestions written={written} />
      </WrittenEditing>
    </LambingProvider>,
  );
}

describe("the owner's written summary in the new look", () => {
  it("reads like the vet's copy, with a nudge to check the AI draft", () => {
    renderSlots(WRITTEN);
    expect(screen.getByText(WRITTEN.overview)).toBeTruthy();
    expect(screen.getByText("Started limping")).toBeTruthy();
    expect(screen.getByText("Dec 1")).toBeTruthy();
    expect(
      screen.getByText(/Drafted with AI from these records\. Check every line/),
    ).toBeTruthy();
    expect(screen.getByText("When should we come back?")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("opens the editor in place of the text, and Cancel goes back", () => {
    renderSlots(WRITTEN);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(
      (screen.getByRole("textbox", { name: "Summary" }) as HTMLInputElement)
        .value,
    ).toBe(WRITTEN.overview);
    // The questions move into the editor while it's open.
    expect(
      (screen.getByRole("textbox", { name: "Question 1" }) as HTMLInputElement)
        .value,
    ).toBe("When should we come back?");
    expect(screen.queryByText("When should we come back?")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("When should we come back?")).toBeTruthy();
  });

  it("offers to draft or write it when nothing is written yet", () => {
    renderSlots(null);
    expect(screen.getByRole("button", { name: "Draft with AI" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Write it yourself" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });
});
