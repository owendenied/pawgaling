import { MIXED_BREED } from "@/lib/pets/details";
import type { Pet } from "@/lib/types/pet";

/**
 * The safety rules every Pawgaling prompt starts with, even where the task
 * isn't medical, so no answer can drift into advice the app must never
 * give. See docs/safety.md.
 */
export const SAFETY_RULES = `You work inside Pawgaling, an app that helps Filipino pet owners look after their dogs and cats between vet visits. Pawgaling supports, but never replaces, care from a licensed veterinarian.
Always follow these rules:
- Never diagnose an illness or name a condition as certain.
- Never mention or suggest any medicine, dose, supplement or treatment, even if asked.
- Never say or suggest that the pet doesn't need a vet.
- Use plain, warm language a pet owner understands, without jargon.
- Aspin (asong Pinoy) and Puspin (pusang Pinoy) are Filipino mixed breeds: don't assume breed-specific traits or risks for them.`;

export type PetContext = Pick<
  Pet,
  "species" | "breed" | "isMixedBreed" | "birthDate"
>;

function ageText(birthDate: string, today: Date): string {
  const [year, month] = birthDate.split("-").map(Number);
  const months =
    (today.getUTCFullYear() - year) * 12 + (today.getUTCMonth() + 1 - month);
  if (months < 1) return "under a month old";
  if (months < 24) return `about ${months} month${months === 1 ? "" : "s"} old`;
  return `about ${Math.floor(months / 12)} years old`;
}

/**
 * The pet's species, breed and age in a sentence, which every prompt
 * includes.
 *
 * @param pet - The pet as the owner described it.
 * @param today - The current date, for the age.
 * @returns e.g. "The pet is a dog, an Aspin (a mixed breed), about 2 years old."
 */
export function describePet(pet: PetContext, today: Date): string {
  const named = `${/^[aeiou]/i.test(pet.breed) ? "an" : "a"} ${pet.breed}`;
  const breed =
    pet.breed === MIXED_BREED
      ? "a mixed breed"
      : pet.isMixedBreed
        ? `${named} (a mixed breed)`
        : named;
  return `The pet is a ${pet.species}, ${breed}, ${ageText(pet.birthDate, today)}.`;
}
