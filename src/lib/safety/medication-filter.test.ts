import { describe, expect, it } from "vitest";

import { fixtures } from "@/lib/ai/fixtures";
import { triageOutputSchema, type TriageOutput } from "@/lib/ai/schemas/triage";

import {
  FALLBACK_WATCH_FOR,
  filterFollowUpOutput,
  filterRecapOutput,
  filterTriageOutput,
  hasUnsafeWording,
  REMOVED_TEXT,
  removeUnsafeSentences,
} from "./medication-filter";

describe("hasUnsafeWording", () => {
  it.each([
    "Give 250 mg twice a day.",
    "Half a tablet with food should help.",
    "A 5ml dose of syrup.",
    "Bigyan siya ng gamot para sa sakit.",
    "Paracetamol can bring the fever down.",
    "Try some hydrogen peroxide to induce vomiting.",
    "An antibiotic ointment will help.",
    "He doesn't need a vet for this.",
    "There's no need to see a vet yet.",
    "You don't have to take him to the vet.",
    "A vet visit isn't needed.",
    "He doesn’t need a vet for this.",
    "A vet isn’t necessary right now.",
    "Give 250  mg of páracetamol.",
    "Try para\u200Bcetamol tonight.",
    "Hindi na kailangan pumunta sa vet.",
  ])("catches %j", (text) => {
    expect(hasUnsafeWording(text)).toBe(true);
  });

  it.each([
    "Bring him to a vet within a day or two.",
    "See a vet if he stops eating.",
    "He ate a treat and is playing normally.",
    "A cream-colored coat with white paws.",
    "Kumakain pa naman siya.",
    "The limp started 2 days ago.",
    // Safety rule 8's own instruction, though its name says "Treatment".
    "The person who was bitten should go to an Animal Bite Treatment Center today.",
    "Pumunta sa animal bite treatment centre ngayon.",
  ])("leaves %j alone", (text) => {
    expect(hasUnsafeWording(text)).toBe(false);
  });

  it("still catches treatment advice beside a bite center", () => {
    expect(
      hasUnsafeWording(
        "Go to an Animal Bite Treatment Center and start the treatment at home.",
      ),
    ).toBe(true);
  });
});

describe("removeUnsafeSentences", () => {
  it("removes only the sentences with unsafe wording", () => {
    expect(
      removeUnsafeSentences(
        "He is limping. Give him half a tablet. A vet should see it soon!",
      ),
    ).toBe("He is limping. A vet should see it soon!");
  });

  it("returns an empty string when nothing is safe", () => {
    expect(removeUnsafeSentences("Give 2 ml of syrup.")).toBe("");
  });
});

describe("filterTriageOutput", () => {
  const limp = triageOutputSchema.parse(fixtures.triage.seeVetSoonLimp);

  it("leaves a safe answer as it is", () => {
    expect(filterTriageOutput(limp)).toEqual(limp);
  });

  it("cleans every field the AI wrote and keeps the schema's shape", () => {
    const unsafe: TriageOutput = {
      ...limp,
      summary: "Give him a painkiller.",
      reasoning: ["No need to see a vet.", "He is still eating."],
      moments: [
        { time: "0:01", observation: "Shown a pill bottle" },
        { time: "0:04", observation: "Lifts the back left paw" },
      ],
      watchFor: ["Not improving after the medicine"],
      redFlags: ["Ate 2 tablets"],
      voiceNote: {
        transcript: "Binigyan ko siya ng gamot kagabi.",
        englishSummary: "The owner gave him medicine last night.",
      },
    };
    const filtered = filterTriageOutput(unsafe);
    expect(filtered).toEqual({
      ...limp,
      summary: REMOVED_TEXT,
      reasoning: ["He is still eating."],
      moments: [{ time: "0:04", observation: "Lifts the back left paw" }],
      watchFor: [FALLBACK_WATCH_FOR],
      redFlags: [],
      voiceNote: {
        // The owner's own words are kept as spoken.
        transcript: "Binigyan ko siya ng gamot kagabi.",
        englishSummary: REMOVED_TEXT,
      },
    });
    expect(triageOutputSchema.safeParse(filtered).success).toBe(true);
  });

  it("uses fallbacks the filter itself would let through", () => {
    expect(hasUnsafeWording(REMOVED_TEXT)).toBe(false);
    expect(hasUnsafeWording(FALLBACK_WATCH_FOR)).toBe(false);
  });
});

describe("filterFollowUpOutput", () => {
  it("cleans a follow-up comparison the same way", () => {
    expect(
      filterFollowUpOutput({
        trend: "better",
        urgency: "monitor",
        summary: "Keep giving the tablets. He walks better.",
        observations: ["Finish the antibiotics."],
        watchFor: ["Ask about a lower dose"],
        redFlags: [],
      }),
    ).toEqual({
      trend: "better",
      urgency: "monitor",
      summary: "He walks better.",
      observations: [REMOVED_TEXT],
      watchFor: [FALLBACK_WATCH_FOR],
      redFlags: [],
    });
  });
});

describe("filterRecapOutput", () => {
  it("gives emptied fields a neutral line", () => {
    expect(
      filterRecapOutput({
        title: "Thanks to the antibiotics!",
        story: "Every dose was given on time.",
        highlights: ["2 tablets a day"],
      }),
    ).toEqual({
      title: "All better!",
      story: REMOVED_TEXT,
      highlights: ["Back to normal"],
    });
  });
});
