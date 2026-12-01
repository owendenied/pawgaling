/*
 * "Start a symptom check" from an answer: the owner's question goes with
 * them into the check's description. It's kept for the browser tab
 * (session storage), never in the URL, so it can't end up in server logs
 * or a shared link.
 */

const KEY = "pawgaling-check-describe:";

/**
 * Keeps a question to start a pet's next check with.
 *
 * @param petId - The pet's id.
 * @param text - The owner's question, in their words.
 */
export function queueCheckDescription(petId: string, text: string) {
  try {
    sessionStorage.setItem(KEY + petId, text);
  } catch {
    // Without storage (a private window), the check starts empty.
  }
}

/**
 * Takes the question kept for a pet's check, so it's used once.
 *
 * @param petId - The pet's id.
 * @returns The text, or null when none is waiting.
 */
export function takeCheckDescription(petId: string): string | null {
  try {
    const value = sessionStorage.getItem(KEY + petId);
    sessionStorage.removeItem(KEY + petId);
    return value;
  } catch {
    return null;
  }
}
