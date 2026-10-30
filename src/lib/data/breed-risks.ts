import "server-only";

import { breedRiskSchema, type BreedRisk } from "@/lib/pets/breed-risks";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * The active breed risks, in order, for the triage prompt. A copy without
 * Supabase (CI) has none; only signed-in owners' checks are triaged.
 *
 * @returns The breed risks.
 * @throws Error when the database can't be read.
 */
export async function getBreedRisks(): Promise<BreedRisk[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("breed_risks")
    .select("id, species, breed, aliases, risk, note, vet_reviewed")
    .eq("active", true)
    .order("sort_order");
  if (error) throw new Error(`Couldn't load breed risks: ${error.message}`);
  return data.map((row) =>
    breedRiskSchema.parse({
      id: row.id,
      species: row.species,
      breed: row.breed,
      aliases: row.aliases,
      risk: row.risk,
      note: row.note,
      vetReviewed: row.vet_reviewed,
    }),
  );
}
