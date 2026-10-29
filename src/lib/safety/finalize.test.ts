import { expect, it } from "vitest";
import { ZodError } from "zod";

import { DISCLAIMER_EN, DISCLAIMER_FIL } from "./disclaimers";
import { buildCheckResult } from "./finalize";

const match = {
  ruleId: "5b0f2c1e-7d4a-4f3e-9c61-2a8e0d9b4c17",
  message: "Trouble breathing. This needs a vet right away.",
};

it("finalizes a red-flag match as go_now with no AI call", () => {
  expect(buildCheckResult({ redFlagMatches: [match] })).toEqual({
    urgency: "go_now",
    redFlagMatches: [match],
    ai: null,
    model: null,
    promptVersion: null,
    disclaimer: { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
  });
});

it("refuses a result with neither an AI answer nor a red flag", () => {
  expect(() => buildCheckResult({ redFlagMatches: [] })).toThrow(ZodError);
});
