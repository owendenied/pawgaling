import "server-only";

import { aiMode } from "@/lib/ai/models";
import { mockRecap, runRecap } from "@/lib/ai/pipelines/recovery-recap";
import { hasCurrentConsent } from "@/lib/consent-status";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { getPetRecovery } from "@/lib/data/recovery";
import { manilaDay } from "@/lib/format/dates";
import { finalizeRecap } from "@/lib/safety/finalize";

const TRENDS = { better: "better", same: "about the same", worse: "worse" };

/**
 * Writes and saves the recap for a plan that just ended in recovery, from
 * its story: the result that started it and each answered check-in. Runs
 * as the owner for reading; `finalizeRecap` saves it. A failure is
 * logged, never thrown: the celebration shows the plan's own numbers
 * without a story.
 *
 * @param ownerId - The signed-in owner.
 * @param petId - The plan's pet.
 * @param planId - The plan, already marked recovered.
 */
export async function writeRecap(
  ownerId: string,
  petId: string,
  planId: string,
): Promise<void> {
  try {
    const [pets, recovery] = await Promise.all([
      getPets(),
      getPetRecovery(petId),
    ]);
    const pet = pets.find((item) => item.id === petId);
    const plan = recovery.plans.find((item) => item.id === planId);
    if (!pet || !plan) throw new Error(`Plan ${planId} is missing`);
    const source = plan.sourceCheckId
      ? await getCheck(plan.sourceCheckId)
      : null;

    const input = {
      ownerId,
      pet,
      plan: {
        title: plan.title,
        startedOn: plan.startedOn,
        endedOn: plan.endedOn ?? manilaDay(new Date()),
      },
      start:
        source?.result?.ai?.summary ??
        source?.result?.redFlagMatches[0]?.message ??
        plan.title,
      checkIns: recovery.checkIns
        .filter((item) => item.planId === plan.id && item.result?.ai)
        .map((item) => ({
          on: manilaDay(item.completedAt ?? item.dueAt),
          trend: TRENDS[item.result!.ai!.trend],
          summary: item.result!.ai!.summary,
        })),
    };
    if (aiMode() === "live" && !(await hasCurrentConsent())) return;
    const answer = aiMode() === "live" ? await runRecap(input) : mockRecap();
    await finalizeRecap({ planId, ownerId, answer });
  } catch (error) {
    console.error("Couldn't write the recovery recap", error);
  }
}
