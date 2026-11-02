import { z } from "zod";

import { idSchema, speciesSchema } from "@/lib/types/common";
import type { Pet } from "@/lib/types/pet";

/**
 * A breed risk from the breed_risks table: context for the triage prompt,
 * never a diagnosis. They are vet-reviewed data: see docs/safety.md before
 * changing one.
 */
export const breedRiskSchema = z.object({
  id: idSchema,
  species: speciesSchema,
  breed: z.string().min(1),
  /** Other spellings owners use. */
  aliases: z.array(z.string().min(1)),
  /** A short name, e.g. "Flat face". */
  risk: z.string().min(1),
  /** What it means for a symptom check, in plain words. */
  note: z.string().min(1),
  vetReviewed: z.boolean(),
});
export type BreedRisk = z.infer<typeof breedRiskSchema>;

// "Shih-Tzu", "shih tzu" and "Shih Tzu " all read the same.
function normalizeBreed(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * The risks that apply to a pet's breed. Mixed breeds, Aspin and Puspin
 * included, have none: a mix's risks can't be read from a breed name.
 *
 * @param risks - The active breed risks.
 * @param pet - The pet's species and breed as the owner gave them.
 * @returns The risks whose breed or one of its spellings matches.
 */
export function breedRisksFor(
  risks: readonly BreedRisk[],
  pet: Pick<Pet, "species" | "breed" | "isMixedBreed">,
): BreedRisk[] {
  if (pet.isMixedBreed) return [];
  const breed = normalizeBreed(pet.breed);
  return risks.filter(
    (risk) =>
      risk.species === pet.species &&
      [risk.breed, ...risk.aliases].some(
        (name) => normalizeBreed(name) === breed,
      ),
  );
}
