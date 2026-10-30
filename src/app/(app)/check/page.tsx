import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CheckFlow } from "@/components/check/check-flow";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { aiMode } from "@/lib/ai/models";
import { taskNearlyUsedUp } from "@/lib/ai/router";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets, getRecovery } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { formatDayAndTime } from "@/lib/format/dates";
import { questionsFor } from "@/lib/safety/red-flags";
import { recentCheck } from "@/lib/types/check";

export const metadata: Metadata = { title: "Symptom check" };

// Warns before a check when live triage is nearly used up today. A failed
// check just skips the warning.
async function triageBusy(): Promise<boolean> {
  if (aiMode() !== "live") return false;
  return taskNearlyUsedUp("triage").catch(() => false);
}

export default async function CheckPage({ searchParams }: PageProps<"/check">) {
  const now = new Date();
  const viewer = await requireViewer();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) redirect("/onboarding");
  const [{ plans, checkIns }, checks, rules] = await Promise.all([
    getRecovery(),
    getChecks(pet.id),
    getRedFlagRules(),
  ]);

  const activePlan =
    plans.find((plan) => plan.petId === pet.id && plan.status === "active") ??
    null;
  const latestCheckIn =
    checkIns
      .filter(
        (checkIn) => checkIn.planId === activePlan?.id && checkIn.completedAt,
      )
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      .at(-1) ?? null;
  // The demo ends the flow on the pet's latest recorded non-emergency check.
  const demoResult =
    viewer.kind === "demo"
      ? checks.find(
          (check) => check.result && check.result.urgency !== "go_now",
        )
      : undefined;

  return (
    <Page
      mood="results"
      title="Symptom check"
      description="Show what's wrong with a short video, a few words and a tap where it hurts."
    >
      <PetSwitcher pets={pets} currentId={pet.id} path="/check" />
      <div className="mt-6">
        <CheckFlow
          petState={{
            pet,
            activePlan,
            latestCheckIn,
            recentCheck: activePlan ? null : recentCheck(checks, now),
          }}
          questions={questionsFor(rules, pet.species).map(
            ({ code, question }) => ({ code, question }),
          )}
          saving={viewer.kind === "owner"}
          demoResultId={demoResult?.id ?? null}
          busyToday={viewer.kind === "owner" && (await triageBusy())}
        />
      </div>

      {checks.length > 0 && (
        <section aria-labelledby="earlier-checks" className="mt-12">
          <h2 id="earlier-checks" className="text-2xl font-extrabold">
            Earlier checks
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {checks.map((check) => (
              <li key={check.id}>
                <Link
                  href={`/check/${check.id}`}
                  className="flex flex-col items-start gap-2 rounded-2xl border-2 border-border bg-card p-4 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube"
                >
                  {check.result && (
                    <UrgencyBadge urgency={check.result.urgency} />
                  )}
                  <span className="font-extrabold">
                    {check.result
                      ? (check.result.ai?.summary ??
                        check.result.redFlagMatches[0]?.message)
                      : "Not finished yet. Open it to try again."}
                  </span>
                  <span className="text-muted-foreground">
                    {formatDayAndTime(check.createdAt, now)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
