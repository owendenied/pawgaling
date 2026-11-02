import { expect, it } from "vitest";

import { triagePrompt as triageV1 } from "./triage.v1";
import { triagePrompt, type TriagePromptInput } from "./triage.v2";

const TODAY = new Date("2026-10-29T00:00:00Z");

const input: TriagePromptInput = {
  pet: {
    name: "Mochi",
    species: "dog",
    breed: "Shih Tzu",
    isMixedBreed: false,
    birthDate: "2022-05-01",
  },
  description: "Maingay ang hinga niya.",
  bodyRegion: "mouth",
  personBitten: false,
  media: [{ kind: "video", type: "video/mp4", bytes: new Uint8Array([1]) }],
  breedRisks: [
    { risk: "Flat face", note: "Noisy or hard breathing matters more." },
  ],
};

it("adds the breed rule to triage.v1's system prompt", () => {
  const { system } = triagePrompt(input, TODAY);
  expect(system.startsWith(triageV1(input, TODAY).system)).toBe(true);
  expect(system).toMatch(/never lower the urgency because of it/);
});

it("lists the breed's risks after the rest of the context", () => {
  const [context, ...media] = triagePrompt(input, TODAY).messages[0]
    .content as { type: string; text?: string }[];
  expect(context.text).toMatch(
    /"""\nWhat this pet's breed is prone to:\n- Flat face: Noisy or hard breathing matters more\.$/,
  );
  expect(media).toEqual(triageV1(input, TODAY).messages[0].content.slice(1));
});

it("sends a mixed breed exactly what triage.v1 sends, apart from the rule", () => {
  const mix = { ...input, breedRisks: [] };
  expect(triagePrompt(mix, TODAY).messages).toEqual(
    triageV1(mix, TODAY).messages,
  );
});
