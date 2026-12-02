import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { EmergencyView } from "@/components/check/result-views";
import { choosePet } from "@/components/shell/pet-switcher";
import { getPets } from "@/lib/data";
import { getPetQuestion } from "@/lib/data/questions";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import { buildCheckResult } from "@/lib/safety/finalize";

export const metadata: Metadata = { title: "Go to a vet now" };

/**
 * Emergency mode for urgent signs that weren't saved: the demo's red-flag
 * matches, and the fallback when an owner's urgent check can't be saved.
 * The rules come from the database by code, never from the URL's text.
 *
 * It also shows an owner's question whose answer listed emergency signs
 * no rule matched, read back from the saved question by its id.
 */
export default async function UrgentPage({
  searchParams,
}: PageProps<"/check/urgent">) {
  const { pet: petId, flags, bitten, question } = await searchParams;
  const pet = choosePet(await getPets(), petId);
  if (!pet) notFound();

  if (typeof question === "string") {
    const asked = await getPetQuestion(question);
    if (asked?.petId !== pet.id || asked.answer.kind !== "emergency") {
      notFound();
    }
    const { redFlagMatches, signs } = asked.answer;
    return (
      <EmergencyView
        pet={pet}
        check={null}
        result={{
          redFlagMatches,
          disclaimer: DISCLAIMERS,
          // The signs came from the AI's answer (filtered), so the
          // disclaimer shows with them.
          ai:
            signs.length > 0
              ? { summary: `Signs you described: ${signs.join(", ")}.` }
              : null,
        }}
        bitten={bitten === "1"}
      />
    );
  }

  const codes = String(flags ?? "")
    .split(",")
    .filter(Boolean);
  // Opened without any sign (an old link, a typed address): there's
  // nothing to show emergency mode for, so start a check instead of a 404.
  if (codes.length === 0) redirect(`/check?pet=${pet.id}`);
  const matches = (await getRedFlagRules())
    .filter(
      (rule) =>
        codes.includes(rule.code) &&
        (rule.species === null || rule.species === pet.species),
    )
    .map((rule) => ({ ruleId: rule.id, message: rule.message }));

  return (
    <EmergencyView
      pet={pet}
      check={null}
      // A ticked sign always means emergency mode, even if its rule can't
      // be matched here: the screen still says "Go to a vet now", only
      // without a reason box. There's no AI answer to finalize either way.
      result={
        matches.length > 0
          ? buildCheckResult({ redFlagMatches: matches })
          : { redFlagMatches: [], disclaimer: DISCLAIMERS, ai: null }
      }
      bitten={bitten === "1"}
    />
  );
}
