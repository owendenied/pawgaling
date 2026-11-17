/*
 * Small moments the pet plays the next time the owner sees it at home:
 * it eats when a dose is marked as given, and waves after a check-in that
 * went well. They're kept for the browser tab (session storage), one per
 * pet, and played once. They're reactions only; the screens carry the
 * words.
 */

export type PetMoment = "eat" | "wave";

const KEY = "pawgaling-moment:";

function isMoment(value: string | null): value is PetMoment {
  return value === "eat" || value === "wave";
}

/**
 * Queues a moment for a pet to play the next time a room shows it. A
 * newer moment replaces one that hasn't played yet.
 *
 * @param petId - The pet's id.
 * @param moment - What the pet does.
 */
export function queueMoment(petId: string, moment: PetMoment) {
  try {
    sessionStorage.setItem(KEY + petId, moment);
  } catch {
    // Without storage (a private window), the moment is skipped.
  }
}

/**
 * Takes a pet's queued moment, so it plays once.
 *
 * @param petId - The pet's id.
 * @returns The moment, or null when none is waiting.
 */
export function takeMoment(petId: string): PetMoment | null {
  try {
    const value = sessionStorage.getItem(KEY + petId);
    sessionStorage.removeItem(KEY + petId);
    return isMoment(value) ? value : null;
  } catch {
    return null;
  }
}
