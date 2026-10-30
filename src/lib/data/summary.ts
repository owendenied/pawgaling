import "server-only";

import { getPetRecords, getPets, getRecovery } from "@/lib/data";
import { buildVetSummary } from "@/lib/summary/build";
import type { Pet } from "@/lib/types/pet";
import type { VetSummary } from "@/lib/types/summary";

import { getCheck, getChecks } from "./checks";
import { getPetRecovery } from "./recovery";

/**
 * The vet summary a link points at. Links come from three places, so the
 * id may be a pet's (Records), a check's (a result) or a recovery plan's
 * (Recovery); a check or plan makes sure that check is in the summary.
 *
 * @param id - A pet, check or recovery plan id.
 * @param now - When the summary is prepared.
 * @returns The summary and its pet, or null when the viewer has no such
 *   pet, check or plan.
 * @throws Error when the database can't be read.
 */
export async function getVetSummary(
  id: string,
  now: Date = new Date(),
): Promise<{ summary: VetSummary; pet: Pet } | null> {
  const pets = await getPets();
  let pet = pets.find((item) => item.id === id);
  let focusCheckId: string | null = null;
  if (!pet) {
    const check = await getCheck(id);
    if (check) {
      pet = pets.find((item) => item.id === check.petId);
      focusCheckId = check.id;
    }
  }
  if (!pet) {
    const plan = (await getRecovery()).plans.find((item) => item.id === id);
    if (plan) {
      pet = pets.find((item) => item.id === plan.petId);
      focusCheckId = plan.sourceCheckId;
    }
  }
  if (!pet) return null;

  const [checks, recovery, { healthRecords }] = await Promise.all([
    getChecks(pet.id),
    getPetRecovery(pet.id),
    getPetRecords(pet.id),
  ]);
  const summary = buildVetSummary(
    {
      pet,
      checks,
      recovery,
      records: healthRecords,
      written: null,
      focusCheckId,
    },
    now,
  );
  return { summary, pet };
}
