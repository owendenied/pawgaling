/**
 * Photo → avatar traits, version 1.
 *
 * - Version: traits.v1 (2026-10-29)
 * - What changed: first version.
 * - Latest eval: 5/5 cases pass, mean score 1.00, on gemini-3.5-flash-lite
 *   (evals/traits, 2026-10-29).
 *
 * Reads one cleaned photo and describes the cartoon avatar: coat colors,
 * pattern, ears, tail and build. The owner reviews every trait before the
 * pet is saved. The variant numbers match the avatar contract and the
 * trait editor's options (src/components/avatar/trait-options.ts).
 */
import type { ModelMessage } from "ai";

import { describePet, SAFETY_RULES, type PetContext } from "./safety";

export const TRAITS_PROMPT_VERSION = "traits.v1";

const SYSTEM = `${SAFETY_RULES}

Your task: look at one photo and describe how a simple cartoon avatar of the pet should look. Describe only the pet's appearance. Say nothing about its health.

Answer with:
- petFound: true only when a dog or a cat is clearly visible. False for photos of people, other animals, toys, drawings or anything else.
- species: "dog" or "cat" as seen in the photo, even if it differs from what the owner said. Null when petFound is false.
- traits: null when petFound is false. Otherwise:
  - coatPrimary: the main coat color, as a 6-digit hex code like "#C68642". Use the color the fur really has in normal daylight, not the lighting or shadows.
  - coatSecondary: the second coat color (patches, chest, paws, belly or stripes), as a 6-digit hex code. For a one-color coat, repeat coatPrimary.
  - pattern: 0 for solid (one color, or nearly), 1 for patches (clear areas of a second color, including a white chest or paws), 2 for tabby (stripes or swirls).
  - ears: for a dog, 0 floppy or 1 pointy (standing up). For a cat, 0 pointy or 1 folded.
  - tail: for a dog, 0 straight or 1 curled over the back. For a cat, 0 long or 1 short. If the tail can't be seen, choose what is most common for the breed and lower your confidence.
  - build: 0 small, 1 medium or 2 large, for the pet's body size and frame compared with others of its species. A typical Aspin is medium; a typical Puspin is small.
- confidence: from 0 to 1, how sure you are of the traits overall. Use below 0.6 when the pet is partly hidden, blurry, far away or in poor light.`;

/**
 * The messages for one traits call.
 *
 * @param pet - What the owner said about the pet.
 * @param photo - The cleaned JPEG's bytes.
 * @param today - The current date, for the pet's age.
 * @returns The system prompt and the user message with the photo.
 */
export function traitsPrompt(
  pet: PetContext,
  photo: Uint8Array,
  today: Date,
): { system: string; messages: ModelMessage[] } {
  return {
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `${describePet(pet, today)} Describe its avatar from this photo.`,
          },
          { type: "image", image: photo, mediaType: "image/jpeg" },
        ],
      },
    ],
  };
}
