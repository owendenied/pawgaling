import { describe, expect, it } from "vitest";

import { fixtures } from "@/lib/ai/fixtures";
import { createMockRedFlagRules } from "@/lib/mock/red-flags";
import { buildAnswer } from "@/lib/safety/finalize";

import { mockAsk, type AskFixture } from "./ask";

const names = Object.keys(fixtures.ask) as AskFixture[];

describe("mockAsk", () => {
  it("defaults to the general answer", () => {
    expect(mockAsk().output).toEqual(fixtures.ask.general);
  });

  // The demo shows these as they are: the safety steps must leave every
  // sentence in place, or the recorded answer models the wrong thing.
  it.each(names)("%s survives the safety steps unchanged", (name) => {
    const answer = mockAsk(name);
    const final = buildAnswer({
      question: "A question about the pet",
      rules: createMockRedFlagRules(),
      species: name.startsWith("mingming") ? "cat" : "dog",
      answer,
    });
    expect(final).toMatchObject({
      kind: "answer",
      text: answer.output.answer,
      watchFor: answer.output.watchFor,
    });
  });
});
