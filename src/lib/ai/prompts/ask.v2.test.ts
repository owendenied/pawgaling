import { expect, it } from "vitest";

import { askPrompt as askPromptV1, type AskPromptInput } from "./ask.v1";
import { askPrompt } from "./ask.v2";

const TODAY = new Date("2026-12-03T00:00:00Z");

const input: AskPromptInput = {
  pet: {
    name: "Mingming",
    species: "cat",
    breed: "Puspin",
    isMixedBreed: true,
    birthDate: "2022-01-20",
    sex: "female",
  },
  check: null,
  plan: null,
  records: [],
  earlier: [],
  question: "Is it cat flu?",
};

it("keeps ask.v1's rules and adds the refusing rule after them", () => {
  const v1 = askPromptV1(input, TODAY);
  const { system } = askPrompt(input, TODAY);
  expect(system.startsWith(v1.system)).toBe(true);
  expect(system).toMatch(/don't name it, don't repeat the owner's word for it/);
});

it("sends the same message as ask.v1", () => {
  expect(askPrompt(input, TODAY).messages).toEqual(
    askPromptV1(input, TODAY).messages,
  );
});
