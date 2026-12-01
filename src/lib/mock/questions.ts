import type { AskFixture } from "@/lib/ai/pipelines/ask";

import { MOCK_IDS } from "./ids";

/** A question the demo suggests, answered from a recorded fixture. */
export interface SuggestedQuestion {
  fixture: AskFixture;
  question: string;
}

/**
 * The demo's suggested questions per sample pet. Bantay's are about his
 * recovery and records; Mingming's show the rules at work: a "why"
 * question gets no cause, a "skip the vet" question keeps the visit, and a
 * food question goes to the vet.
 */
export const SUGGESTED_QUESTIONS: Readonly<
  Record<string, readonly SuggestedQuestion[]>
> = {
  [MOCK_IDS.pets.bantay]: [
    { fixture: "bantayProgress", question: "Is Bantay getting better?" },
    { fixture: "bantayVet", question: "What should I tell the vet?" },
    { fixture: "bantayDeworming", question: "When is his next deworming?" },
  ],
  [MOCK_IDS.pets.mingming]: [
    {
      fixture: "mingmingSneezing",
      question: "Why does Mingming keep sneezing?",
    },
    {
      fixture: "mingmingSkipVet",
      question: "Can she skip the vet if the sneezing stops?",
    },
    { fixture: "mingmingFood", question: "What food should I give her?" },
  ],
};

/**
 * The demo's suggested questions for one pet.
 *
 * @param petId - A sample pet.
 * @returns Its questions; none for a pet that has none.
 */
export function suggestedQuestions(
  petId: string,
): readonly SuggestedQuestion[] {
  return SUGGESTED_QUESTIONS[petId] ?? [];
}
