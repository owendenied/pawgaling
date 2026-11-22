import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { CheckInFlow } from "@/components/recovery/check-in-flow";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { fixtures } from "@/lib/ai/fixtures";
import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { requireViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { touches } from "@/lib/copy/touches";
import { getPets } from "@/lib/data";
import { formatDayAndTime } from "@/lib/format/dates";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { healingProgress } from "@/lib/recovery/healing";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import { questionsFor } from "@/lib/safety/red-flags";
import type { CheckInResult } from "@/lib/types/recovery";

export const metadata: Metadata = { title: "Check-in" };

// The demo's recorded comparisons, in the finalized shape the UI reads.
function mockResult(fixture: unknown): CheckInResult {
  const ai = followUpOutputSchema.parse(fixture);
  return {
    urgency: ai.urgency,
    redFlagMatches: [],
    ai,
    model: "mock",
    promptVersion: "mock",
    disclaimer: DISCLAIMERS,
  };
}

export default async function CheckInPage({
  searchParams,
}: PageProps<"/recovery/check-in">) {
  const viewer = await requireViewer();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) notFound();
  const [recovery, rules] = await Promise.all([
    getPetRecovery(pet.id),
    getRedFlagRules(),
  ]);
  const { plan, checkIns, latestCheckIn, nextCheckIn } =
    activeRecovery(recovery);
  if (!plan) redirect(`/recovery?pet=${pet.id}`);

  const now = new Date();
  // Owners answer scheduled check-ins once they open; urgent signs can always
  // be checked immediately via a new symptom check.
  if (viewer.kind === "owner" && !nextCheckIn) {
    return (
      <Page
        mood="results"
        title={touches.getWell(await getLanguage(), pet.name)}
      >
        <p className="type-body">
          Every check-in in this plan is done. If {pet.name} seems worse, or
          you&apos;re worried, see a vet or run a new symptom check.
        </p>
        <Link
          href={`/recovery?pet=${pet.id}`}
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          Back to the recovery plan
        </Link>
      </Page>
    );
  }

  if (
    viewer.kind === "owner" &&
    nextCheckIn &&
    Date.parse(nextCheckIn.dueAt) > now.getTime()
  ) {
    return (
      <Page
        mood="results"
        title={`Next check-in opens ${formatDayAndTime(nextCheckIn.dueAt, now)}`}
      >
        <div className="rounded-card border-2 border-line bg-snow p-6">
          <p className="type-body">
            Scheduled recovery check-ins unlock at their planned time so{" "}
            {pet.name}&apos;s progress stays on track. If {pet.name} seems worse
            or shows any urgent signs right now, run an immediate symptom check.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/check?pet=${pet.id}`}
              className={buttonVariants({ size: "lg" })}
            >
              Run a symptom check now
            </Link>
            <Link
              href={`/recovery?pet=${pet.id}`}
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              Back to recovery plan
            </Link>
          </div>
        </div>
      </Page>
    );
  }

  // The flow shell takes over the screen; the urgent-signs step comes first.
  return (
    <CheckInFlow
      petState={{
        pet,
        activePlan: plan,
        latestCheckIn,
        healing: healingProgress(plan, checkIns, new Date()),
      }}
      plan={plan}
      questions={questionsFor(rules, pet.species).map(({ code, question }) => ({
        code,
        question,
      }))}
      checkInId={viewer.kind === "owner" ? (nextCheckIn?.id ?? null) : null}
      results={{
        better: mockResult(fixtures.followUp.better),
        worse: mockResult(fixtures.followUp.worse),
      }}
    />
  );
}
