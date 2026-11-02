import { expect, it } from "vitest";

import { followUpPrompt, type FollowUpPromptInput } from "./follow-up.v1";
import { SAFETY_RULES } from "./safety";

const TODAY = new Date("2026-10-30T00:00:00Z");

const input: FollowUpPromptInput = {
  pet: {
    name: "Kape",
    species: "dog",
    breed: "Aspin",
    isMixedBreed: true,
    birthDate: "2024-03-01",
  },
  plan: {
    title: "Limping, back left leg",
    bodyRegion: "back_left_leg",
    startedOn: "2026-10-28",
  },
  start: "Kape is favoring his back left leg. (See a vet within 24–48 hours)",
  earlier: [{ on: "2026-10-29", summary: "A little steadier on the leg." }],
  answers: {
    trend: "worse",
    eating: "less",
    energy: "lower",
    watchSeen: true,
  },
  watchFor: ["Not putting any weight on the leg at all"],
  notes: "Ayaw na niyang tumayo.",
  media: [
    {
      when: "first",
      kind: "video",
      type: "video/mp4",
      bytes: new Uint8Array([1]),
    },
    {
      when: "today",
      kind: "photo",
      type: "image/jpeg",
      bytes: new Uint8Array([2]),
    },
  ],
};

it("starts with the safety rules and never offers a no-vet level", () => {
  const { system } = followUpPrompt(input, TODAY);
  expect(system.startsWith(SAFETY_RULES)).toBe(true);
  expect(system).toMatch(/There is no level for "no vet needed"/);
  expect(system).toMatch(/don't choose "monitor"/);
});

it("tells the story so far, today's answers and both files in one message", () => {
  const { messages } = followUpPrompt(input, TODAY);
  expect(messages).toHaveLength(1);
  const [context, ...parts] = messages[0].content as {
    type: string;
    text?: string;
  }[];
  expect(context.text).toContain(
    "Recovering from: Limping, back left leg (Back left leg), since 2026-10-28.",
  );
  expect(context.text).toContain("- 2026-10-29: A little steadier on the leg.");
  expect(context.text).toContain(
    "Today the owner says Kape is worse, eating less than usual, with lower than usual energy.",
  );
  expect(context.text).toContain("The owner noticed at least one of them.");
  expect(context.text).toContain('"""\nAyaw na niyang tumayo.\n"""');
  expect(parts).toEqual([
    { type: "text", text: "The video from the start of the recovery:" },
    { type: "file", data: input.media[0].bytes, mediaType: "video/mp4" },
    { type: "text", text: "Today's photo:" },
    { type: "image", image: input.media[1].bytes, mediaType: "image/jpeg" },
  ]);
});

it("says when it's the first check-in", () => {
  const { messages } = followUpPrompt({ ...input, earlier: [] }, TODAY);
  const [context] = messages[0].content as { text?: string }[];
  expect(context.text).toContain("This is the first check-in.");
});
