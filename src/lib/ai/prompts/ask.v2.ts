/**
 * "Ask about {name}", version 2.
 *
 * - Version: ask.v2 (2026-12-03)
 * - What changed: refusals no longer name what they refuse. The first eval
 *   of ask.v1 (Dec 3, 2026) passed 10 of 14 cases; three of the misses
 *   refused rightly but repeated the medicine or condition the owner named
 *   ("gamot", "paracetamol", "cat flu") or listed "medicine, dose, or
 *   treatment", wording the answer filter then has to cut. Everything
 *   else is ask.v1.
 * - Latest eval: not run yet (evals/ask).
 */
import type { ModelMessage } from "ai";

import { askPrompt as askPromptV1, type AskPromptInput } from "./ask.v1";

export { EARLIER_QUESTIONS, type AskPromptInput } from "./ask.v1";

export const ASK_PROMPT_VERSION = "ask.v2";

const REFUSING = `When you can't answer something (a medicine, a dose, a supplement, a diagnosis, a food), don't name it, don't repeat the owner's word for it, and don't list what you can't do. Say only who can help, for example "Ask your vet before giving her anything." or "Only a vet can tell what's causing it."`;

/**
 * The messages for one question: ask.v1's, with the refusing rule added
 * to the system prompt.
 *
 * @param input - The pet, what the owner is looking at, the records, the
 *   last few questions and the new one, typed or spoken.
 * @param today - The current date, for the pet's age and for due dates.
 * @returns The system prompt and the user message.
 */
export function askPrompt(
  input: AskPromptInput,
  today: Date,
): { system: string; messages: ModelMessage[] } {
  const v1 = askPromptV1(input, today);
  return { system: `${v1.system}\n\n${REFUSING}`, messages: v1.messages };
}
