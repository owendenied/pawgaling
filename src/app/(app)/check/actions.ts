"use server";

import { requireOwnerId, requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { checkFolder } from "@/lib/media/storage";
import { finalizeCheck } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";
import { createClient } from "@/lib/supabase/server";
import {
  checkAnswersSchema,
  newCheckSchema,
  type CheckAnswers,
  type NewCheck,
} from "@/lib/types/check";

export type SaveCheckResult =
  | {
      checkId: string;
      /** True when a red-flag rule matched: the check goes straight to emergency mode. */
      urgent: boolean;
    }
  | { error: string };

/**
 * Saves a symptom check for the signed-in owner once its media is
 * uploaded, then runs the red-flag rules on the owner's answers and
 * description. A match finalizes the check as "Go to a vet now" without
 * any AI call; otherwise it stays "analyzing" for triage.
 *
 * @param input - The check; checked again here, since it comes from the browser.
 * @returns The new check's id, or an error to show.
 */
export async function saveCheck(input: NewCheck): Promise<SaveCheckResult> {
  const ownerId = await requireOwnerId();
  const parsed = newCheckSchema.safeParse(input);
  const check = parsed.data;
  if (
    !check ||
    check.media.some((item) => !item.path.startsWith(checkFolder(ownerId)))
  ) {
    return { error: "Something in this check doesn't look right. Try again." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .insert({
      pet_id: check.petId,
      description: check.description,
      body_region: check.bodyRegion,
      person_bitten: check.personBitten,
      answers: check.answers,
    })
    .select("id")
    .single();
  if (error) {
    return {
      error: "We couldn't save the check. Check your connection and try again.",
    };
  }

  if (check.media.length > 0) {
    const media = await supabase.from("check_media").insert(
      check.media.map((item) => ({
        check_id: data.id,
        kind: item.kind,
        path: item.path,
        duration_seconds: item.durationSeconds,
      })),
    );
    if (media.error) {
      // A check without the clip it was about would be misleading.
      await supabase.from("symptom_checks").delete().eq("id", data.id);
      return { error: "We couldn't save the video or voice note. Try again." };
    }
  }

  const pet = (await getPets()).find((item) => item.id === check.petId);
  if (!pet) throw new Error("The check's pet is missing");
  const redFlagMatches = matchRedFlags(await getRedFlagRules(), {
    species: pet.species,
    answers: check.answers,
    texts: [check.description],
  });
  if (redFlagMatches.length > 0) {
    try {
      await finalizeCheck({ checkId: data.id, ownerId, redFlagMatches });
    } catch (error) {
      // The result page runs the same rules on an unfinished check, so the
      // owner still sees emergency mode.
      console.error(error);
    }
  }
  return { checkId: data.id, urgent: redFlagMatches.length > 0 };
}

/**
 * The demo's red-flag check: the same rules on the same answers and
 * words, but nothing is saved.
 *
 * @param input - The pet, the answers and the description.
 * @returns The codes of the rules that matched.
 */
export async function previewRedFlags(input: {
  petId: string;
  answers: CheckAnswers;
  description: string;
}): Promise<string[]> {
  await requireViewer();
  const answers = checkAnswersSchema.parse(input.answers);
  const pet = (await getPets()).find((item) => item.id === input.petId);
  if (!pet) return [];
  const rules = await getRedFlagRules();
  const matched = new Set(
    matchRedFlags(rules, {
      species: pet.species,
      answers,
      texts: [input.description.slice(0, 2000)],
    }).map((match) => match.ruleId),
  );
  return rules.filter((rule) => matched.has(rule.id)).map((rule) => rule.code);
}
