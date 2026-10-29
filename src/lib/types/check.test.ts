import { describe, expect, it } from "vitest";

import type { TriageOutput } from "@/lib/ai/schemas/triage";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";

import { checkResultSchema, newCheckSchema } from "./check";

const triage: TriageOutput = {
  urgency: "see_vet_soon",
  summary: "Bantay is favoring his front left leg.",
  reasoning: ["The video shows him lifting the front left paw."],
  moments: [{ time: "0:04", observation: "Lifts the front left paw" }],
  watchFor: ["Not putting any weight on the leg"],
  followUp: { checkInAfterHours: 24 },
  redFlags: [],
  voiceNote: null,
};

const redFlag = {
  ruleId: "f9a18d9a-90dd-4ce8-bf82-095015f35070",
  message: "A swollen, hard belly with retching is an emergency.",
};

describe("checkResultSchema", () => {
  it("accepts an AI result with no red flags", () => {
    const result = {
      urgency: "see_vet_soon",
      redFlagMatches: [],
      ai: triage,
      model: "gemini-flash",
      promptVersion: "triage.v1",
      disclaimer: DISCLAIMERS,
    };
    expect(checkResultSchema.safeParse(result).success).toBe(true);
  });

  it("rejects a red-flag match that isn't go_now", () => {
    const result = {
      urgency: "see_vet_soon",
      redFlagMatches: [redFlag],
      ai: triage,
      model: "gemini-flash",
      promptVersion: "triage.v1",
      disclaimer: DISCLAIMERS,
    };
    expect(checkResultSchema.safeParse(result).success).toBe(false);
  });

  it("allows skipping the AI call only when a red flag matched first", () => {
    const skipped = {
      urgency: "go_now",
      redFlagMatches: [redFlag],
      ai: null,
      model: null,
      promptVersion: null,
      disclaimer: DISCLAIMERS,
    };
    expect(checkResultSchema.safeParse(skipped).success).toBe(true);
    expect(
      checkResultSchema.safeParse({ ...skipped, redFlagMatches: [] }).success,
    ).toBe(false);
  });
});

describe("newCheckSchema", () => {
  const check = {
    petId: "29796ee1-c4ff-44dd-901a-e78f7420ad09",
    description: "Limping since this morning",
    bodyRegion: "front_left_leg",
    personBitten: false,
    answers: { breathing: false },
    media: [],
  };

  it("needs a description or a file", () => {
    expect(newCheckSchema.safeParse(check).success).toBe(true);
    expect(
      newCheckSchema.safeParse({ ...check, description: "  " }).success,
    ).toBe(false);
    expect(
      newCheckSchema.safeParse({
        ...check,
        description: "",
        media: [
          {
            kind: "voice_note",
            path: "o/checks/a.webm",
            durationSeconds: null,
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("takes one file of each kind", () => {
    const video = {
      kind: "video",
      path: "o/checks/a.mp4",
      durationSeconds: 12,
    };
    expect(
      newCheckSchema.safeParse({ ...check, media: [video, video] }).success,
    ).toBe(false);
  });

  it("keys answers by rule code", () => {
    expect(
      newCheckSchema.safeParse({ ...check, answers: { "Not a code": true } })
        .success,
    ).toBe(false);
  });
});
