/*
 * Per-model generation settings, applied by the router to every attempt
 * and by the evals, so both measure the same calls. No model is named
 * here: the rules go by model family, and the models themselves come from
 * the AI_MODELS_* lists.
 */

/**
 * How much Gemini 3 and later models think before answering. Their default
 * (high for Gemini 4 Hydrogen) can add many seconds to a call; "low" keeps
 * answers quick, and the evals check it keeps them right.
 */
export const THINKING_LEVEL = "low";

/**
 * Gemini models from version 3 on take a thinking level, except Flash-Lite,
 * which doesn't think by default, so a level would only slow it down.
 * Gemma and older Gemini models are left as they are.
 */
const TAKES_THINKING_LEVEL =
  /^gemini-(?:[3-9]|\d{2,})(?:\.\d+)?-(?!.*flash-lite)/i;

/**
 * The provider options for one model's call.
 *
 * @param model - The exact model ID, e.g. "gemini-3.6-flash".
 * @returns Gemini's thinking setting for models that take one; undefined
 *   for the rest, which keep their defaults.
 */
export function providerOptionsFor(
  model: string,
):
  | { google: { thinkingConfig: { thinkingLevel: typeof THINKING_LEVEL } } }
  | undefined {
  return TAKES_THINKING_LEVEL.test(model)
    ? { google: { thinkingConfig: { thinkingLevel: THINKING_LEVEL } } }
    : undefined;
}
