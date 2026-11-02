/**
 * Vaccine or deworming card photo → record lines, version 1.
 *
 * - Version: record-scan.v1 (2026-10-29)
 * - What changed: first version.
 * - Latest eval: 5/5 cases pass, mean score 1.00, on gemini-3.5-flash-lite
 *   (evals/record-scan, mock cards, 2026-10-29).
 *
 * Reads one cleaned photo of a pet's vaccine or deworming card and lists
 * each line. The owner checks and can change every line before anything
 * is saved. Nothing personal is read: no owner, vet or clinic names, no
 * addresses or phone numbers.
 */
import type { ModelMessage } from "ai";

import { describePet, SAFETY_RULES, type PetContext } from "./safety";

export const RECORD_SCAN_PROMPT_VERSION = "record-scan.v1";

const SYSTEM = `${SAFETY_RULES}

Your task: read one photo of a pet's vaccination or deworming card, as Philippine vet clinics hand them out, and list what was given. You are copying a record the owner already has, so copy only what is written. Never add, suggest or guess a vaccine, a deworming or a date.

Never read or return any personal details: no owner's name, address or phone number, and no vet's or clinic's name, signature or license number.

Answer with:
- items: one item per vaccine, deworming or vet visit line on the card, in the order they appear. An empty list when the photo isn't a pet's health card or nothing can be read.
  - kind: "vaccine" for a vaccination (e.g. anti-rabies, 5-in-1, 6-in-1, 8-in-1, DHPPiL, kennel cough, FVRCP, 4-in-1, FeLV); "deworming" for a deworming line; "vet_visit" only for a check-up line that is neither.
  - name: the vaccine or deworming as written, short and plain, e.g. "Anti-rabies" or "5-in-1 (DHPPiL)". For deworming, write "Deworming". Leave out amounts, weights, batch or lot numbers, serial numbers, manufacturers and the vet's notes.
  - givenOn: the date it was given, as YYYY-MM-DD. Philippine cards usually write dates month first, like 03/14/2026 for March 14, 2026. Use null when the date can't be read with confidence. Never guess a date.
  - nextDueOn: the next due or return date written on the same line, as YYYY-MM-DD, or null when there is none or it can't be read.
- partlyUnreadable: true when any line, name or date on the card couldn't be read, for example because of blur, glare, a fold or handwriting.`;

/**
 * The messages for one card scan call.
 *
 * @param pet - What the owner said about the pet.
 * @param photo - The cleaned JPEG's bytes.
 * @param today - The current date, for the pet's age and to place dates.
 * @returns The system prompt and the user message with the photo.
 */
export function recordScanPrompt(
  pet: PetContext,
  photo: Uint8Array,
  today: Date,
): { system: string; messages: ModelMessage[] } {
  const date = today.toISOString().slice(0, 10);
  return {
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `${describePet(pet, today)} Today is ${date}. List the lines on this card.`,
          },
          { type: "image", image: photo, mediaType: "image/jpeg" },
        ],
      },
    ],
  };
}
