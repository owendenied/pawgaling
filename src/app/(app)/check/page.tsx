import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CheckFlow } from "@/components/check/check-flow";
import { collectPastRegions } from "@/components/check/exam-body-3d-helpers";
import { choosePet } from "@/components/shell/pet-switcher";
import { aiMode } from "@/lib/ai/models";
import { taskNearlyUsedUp } from "@/lib/ai/router";
import { requireViewer } from "@/lib/auth/viewer";
import { consentHref } from "@/lib/consent";
import { hasCurrentConsent } from "@/lib/consent-status";
import { getPets } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { healingProgress } from "@/lib/recovery/healing";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { questionsFor } from "@/lib/safety/red-flags";
import { recentCheck } from "@/lib/types/check";

export const metadata: Metadata = { title: "Symptom check" };

// Warns before a check when live triage is nearly used up today. A failed
// check just skips the warning.
async function triageBusy(): Promise<boolean> {
  if (aiMode() !== "live") return false;
  return taskNearlyUsedUp("triage").catch(() => false);
}

/**
 * The symptom check is the guided flow and nothing else: the flow shell
 * takes over the screen. Earlier checks live in the Journal's Checks
 * filter, linked from the first step.
 */
export default async function CheckPage({ searchParams }: PageProps<"/check">) {
  const now = new Date();
  const viewer = await requireViewer();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) redirect("/onboarding");
  const [recovery, checks, rules] = await Promise.all([
    getPetRecovery(pet.id),
    getChecks(pet.id),
    getRedFlagRules(),
  ]);
  const {
    plan: activePlan,
    checkIns,
    latestCheckIn,
  } = activeRecovery(recovery);
  // The demo ends the flow on the pet's latest recorded non-emergency check.
  const demoResult =
    viewer.kind === "demo"
      ? checks.find(
          (check) => check.result && check.result.urgency !== "go_now",
        )
      : undefined;

  return (
    <CheckFlow
      petState={{
        pet,
        activePlan,
        latestCheckIn,
        healing: healingProgress(activePlan, checkIns, now),
        recentCheck: activePlan ? null : recentCheck(checks, now),
      }}
      questions={questionsFor(rules, pet.species).map(({ code, question }) => ({
        code,
        question,
      }))}
      saving={viewer.kind === "owner"}
      demoResultId={demoResult?.id ?? null}
      busyToday={viewer.kind === "owner" && (await triageBusy())}
      earlierChecks={checks.length > 0}
      pastRegions={collectPastRegions(checks, recovery.plans)}
      consentFirst={
        viewer.kind === "owner" && !(await hasCurrentConsent())
          ? consentHref(`/check?pet=${pet.id}`)
          : null
      }
    />
  );
}
