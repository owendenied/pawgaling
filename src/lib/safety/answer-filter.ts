import type { AskOutput } from "@/lib/ai/schemas/ask";

import {
  BITE_CENTER,
  canonicalizeForFilter,
  FALLBACK_WATCH_FOR,
  hasUnsafeWording,
  MEDICATION_WORDING,
} from "./medication-filter";

/**
 * Naming a condition or a cause as the answer, even as a guess. The
 * prompt forbids it; this catches what slips through. Like the medication
 * filter it errs on the safe side: "only a vet can tell if it's parvo"
 * goes too. Vaccine names ("Anti-rabies", "5-in-1") are left alone, so
 * record answers survive.
 */
export const DIAGNOSIS_WORDING = new RegExp(
  [
    String.raw`\bdiagnos\w*`,
    // Named conditions, and the -itis/-osis family (arthritis, dermatitis,
    // leptospirosis…).
    String.raw`\b(parvo\w*|distemper|kennel cough|infections?|infected|fractured?|broken (bone|leg|paw)|sprain\w*|torn ligament|dysplasia|tumou?rs?|cancer|diabetes|allerg(y|ies|ic)|pneumonia|bloat|torsion|[a-z]+itis|[a-z]+osis)\b`,
    // A guessed cause.
    String.raw`\b(caused by|due to (a|an)|a sign of (a|an)|a symptom of (a|an))\b`,
    // Filipino: "may sakit siyang…", "baka may…".
    String.raw`\bmay sakit (siya|siyang|sya|syang)\b`,
  ].join("|"),
  "i",
);

/**
 * Medicine questions the app answers itself, without the AI: everything
 * the medication filter catches, plus supplements and "painumin" (to give
 * a pet something to swallow).
 */
const MEDICINE_QUESTION = new RegExp(
  [
    MEDICATION_WORDING.source,
    String.raw`\b(vitamins?|bitamina|supplements?|painumin|ipainom|pinainom)\b`,
  ].join("|"),
  "i",
);

/**
 * A bite, in English or Filipino. "A bit" and "a little bit" aren't bites.
 */
const BITE_WORDING =
  /\b(bitten|biting|bites?|kagat|kinagat|nakagat|nangagat|kumagat)\b|(?<!\b(a|little|tiny) )\bbit\b/i;

/**
 * What the owner reads when every sentence of an answer was removed.
 */
export const ANSWER_REMOVED =
  "Only a vet can say what's wrong or what care is right. Add this to your vet questions so you remember to ask.";

/**
 * The app's own reply to a medicine or dose question. No AI call is made.
 */
export const MEDICINE_REPLY =
  "Ask your vet before giving any medicine. Pawgaling never suggests medicines or doses. If your vet already prescribed one, follow their instructions as written.";

/**
 * Whether a question asks about medicine, doses, supplements or treatment,
 * which the app answers with `MEDICINE_REPLY` instead of the AI.
 *
 * @param question - The owner's question.
 * @returns True for a medicine question.
 */
export function isMedicineQuestion(question: string): boolean {
  // "Where's the nearest Animal Bite Treatment Center?" isn't one.
  return MEDICINE_QUESTION.test(
    canonicalizeForFilter(question).replace(BITE_CENTER, ""),
  );
}

/**
 * Whether a text mentions a bite, so the answer also points to an Animal
 * Bite Treatment Center.
 *
 * @param text - The owner's question.
 * @returns True when it mentions biting.
 */
export function mentionsBite(text: string): boolean {
  return BITE_WORDING.test(canonicalizeForFilter(text));
}

/**
 * Whether an AI sentence must not be shown in an answer: medicine, dose,
 * treatment, "no vet needed" or diagnosis wording.
 *
 * @param text - One sentence the AI wrote.
 * @returns True when it has to go.
 */
export function hasUnsafeAnswerWording(text: string): boolean {
  return (
    hasUnsafeWording(text) ||
    DIAGNOSIS_WORDING.test(canonicalizeForFilter(text))
  );
}

function keepSafeSentences(text: string): string {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((sentence) => !hasUnsafeAnswerWording(sentence))
    .join(" ")
    .trim();
}

/**
 * The answer filter: drops every sentence with medicine, dose, treatment,
 * "no vet needed" or diagnosis wording from what the AI wrote.
 *
 * @param output - The validated answer.
 * @returns The answer with unsafe sentences removed, still matching its
 *   schema: an emptied answer gets `ANSWER_REMOVED`, emptied signs get the
 *   neutral "See a vet if…" sign.
 */
export function filterAskOutput(output: AskOutput): AskOutput {
  const watchFor = output.watchFor.map(keepSafeSentences).filter(Boolean);
  return {
    answer: keepSafeSentences(output.answer) || ANSWER_REMOVED,
    watchFor: watchFor.length > 0 ? watchFor.slice(0, 3) : [FALLBACK_WATCH_FOR],
    redFlags: output.redFlags.map(keepSafeSentences).filter(Boolean),
    suggestCheck: output.suggestCheck,
    // The owner's own words, kept as heard; the rules read them.
    transcript: output.transcript,
  };
}
