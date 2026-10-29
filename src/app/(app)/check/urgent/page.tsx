import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmergencyView } from "@/components/check/result-views";
import { choosePet } from "@/components/shell/pet-switcher";
import { getPets } from "@/lib/data";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { buildCheckResult } from "@/lib/safety/finalize";

export const metadata: Metadata = { title: "Go to a vet now" };

/**
 * Emergency mode for urgent signs that weren't saved: the demo's red-flag
 * matches, and the fallback when an owner's urgent check can't be saved.
 * The rules come from the database by code, never from the URL's text.
 */
export default async function UrgentPage({
  searchParams,
}: PageProps<"/check/urgent">) {
  const { pet: petId, flags, bitten } = await searchParams;
  const pet = choosePet(await getPets(), petId);
  if (!pet) notFound();

  const codes = String(flags ?? "").split(",");
  const matches = (await getRedFlagRules())
    .filter(
      (rule) =>
        codes.includes(rule.code) &&
        (rule.species === null || rule.species === pet.species),
    )
    .map((rule) => ({ ruleId: rule.id, message: rule.message }));
  if (matches.length === 0) notFound();

  return (
    <EmergencyView
      pet={pet}
      check={null}
      result={buildCheckResult({ redFlagMatches: matches })}
      bitten={bitten === "1"}
    />
  );
}
