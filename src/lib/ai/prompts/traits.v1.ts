/**
 * Photo → avatar traits. Version 3 adds seated figure options to the
 * coat textures, facial details, patterns, ears and tails in version 2.
 *
 * Reads one cleaned photo and describes the cartoon avatar: coat colors,
 * pattern, ears, tail and build. The owner reviews every trait before the
 * pet is saved. The variant numbers match the avatar contract and the
 * trait editor's options (src/components/avatar/trait-options.ts).
 */
import type { ModelMessage } from "ai";

import { describePet, SAFETY_RULES, type PetContext } from "./safety";

export const TRAITS_PROMPT_VERSION = "traits.v3";

const SYSTEM = `${SAFETY_RULES}

Your task: look at one photo and describe how a simple cartoon avatar of the pet should look. Describe only the pet's appearance. Say nothing about its health.

Answer with:
- petFound: true only when a dog or a cat is clearly visible. False for photos of people, other animals, toys, drawings or anything else.
- species: "dog" or "cat" as seen in the photo, even if it differs from what the owner said. Null when petFound is false.
- traits: null when petFound is false. Otherwise:
  - coatPrimary: the main coat color, as a 6-digit hex code like "#C68642". Use the color the fur really has in normal daylight, not the lighting or shadows.
  - coatSecondary: the second coat color (patches, chest, paws, belly or stripes), as a 6-digit hex code. For a one-color coat, repeat coatPrimary.
  - coatTertiary: a third distinct coat color as a 6-digit hex code, or null when no third color is visible.
  - pattern: 0 solid, 1 piebald patches, 2 tabby/tiger, 3 brindle, 4 merle/dapple, 5 tuxedo, 6 pointed (contrasting face, ears, paws and tail), 7 calico/tortoiseshell, 8 saddle/blanket, 9 spotted, 10 husky-style mask. Only the owner can choose pattern 11 (custom skin).
  - ears: for a dog, 0 floppy, 1 pointy, 2 half-flop/button, 3 rose/folded. For a cat, 0 pointy, 1 rose/folded, 2 half-flop/button, 3 floppy. For either species: 4 long hound, 5 rounded, 6 cropped/tufted, 7 ear-tipped (a visibly missing tip on one otherwise pointy ear).
  - tail: 0 straight or upright. For a dog, 1 curled and 3 bobtail. For a cat, 1 bobtail and 3 curled. For either species: 2 plume, 4 kinked/hooked, 5 whip/thin. Use 0 and lower confidence if hidden.
  - build: 0 small, 1 medium or 2 large, for the pet's body size and frame compared with others of its species. A typical Aspin is medium; a typical Puspin is small.
  - figure: 1 standard seated, 2 broad and stocky, 3 narrow and slender, or 4 noticeably short legs. Use 1 when unclear.
  - muzzle: 0 standard, 1 snub, 2 long, 3 broad/boxy, 4 fluffy/bearded.
  - coatType: 0 smooth/short, 1 double/fluffy, 2 curly/wavy, 3 wire/scruffy.
  - eyeColorLeft and eyeColorRight: the iris color of each of the pet's own eyes as a 6-digit hex code. Report each independently, using null for any hidden or unclear eye. In a head-on photo the pet's left eye is on the viewer's right.
  - markings: a list of clearly visible markings chosen from "eyebrows" (tan pips), "muzzleMask", "blaze" and "socks". Use an empty list if none are visible.
  - customSkin: always {"bandana": false, "charm": "none", "recoveryCone": false}. The owner chooses accessories.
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
