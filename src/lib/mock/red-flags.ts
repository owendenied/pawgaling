import type { RedFlagRule } from "@/lib/safety/red-flags";

import { MOCK_IDS } from "./ids";

/**
 * A few of the starter red-flag rules, for the demo when Supabase isn't
 * set up (as in CI). The real rules live in the red_flag_rules table;
 * keep this wording in step with the migration that seeds them.
 */
export function createMockRedFlagRules(): RedFlagRule[] {
  return [
    {
      id: MOCK_IDS.redFlagRules.breathing,
      code: "breathing",
      species: null,
      question:
        "Struggling to breathe, breathing with the mouth open, or blue or gray gums?",
      keywords: ["can't breathe", "struggling to breathe", "hirap huminga"],
      message: "Trouble breathing. This needs a vet right away.",
      vetReviewed: false,
    },
    {
      id: MOCK_IDS.redFlagRules.collapse,
      code: "collapse",
      species: null,
      question: "Collapsed, fainted, or can't stand up?",
      keywords: ["collapsed", "hinimatay", "hindi makatayo"],
      message: "Collapse or can't stand. This needs a vet right away.",
      vetReviewed: false,
    },
    {
      id: MOCK_IDS.redFlagRules.poisoning,
      code: "poisoning",
      species: null,
      question:
        "Might have eaten something poisonous (chocolate, rat poison, human medicine, chemicals)?",
      keywords: ["chocolate", "rat poison", "lason"],
      message: "Possible poisoning. This needs a vet right away.",
      vetReviewed: false,
    },
  ];
}
