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
import { getPets } from "@/lib/data";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { formatDayAndTime } from "@/lib/format/dates";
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
  const now = new Date();
  const viewer = await requireViewer();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) notFound();
  const [recovery, rules] = await Promise.all([
    getPetRecovery(pet.id),
    getRedFlagRules(),
  ]);
  const { plan, latestCheckIn, nextCheckIn } = activeRecovery(recovery);
  if (!plan) redirect(`/recovery?pet=${pet.id}`);

  // Owners answer the next open check-in, early or late.
  if (viewer.kind === "owner" && !nextCheckIn) {
    return (
      <Page mood="results" title={`Pagaling ka, ${pet.name}!`}>
        <p className="text-lg">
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

  return (
    <Page
      mood="results"
      title={`Pagaling ka, ${pet.name}!`}
      description={
        nextCheckIn
          ? `Check-in for ${formatDayAndTime(nextCheckIn.dueAt, now)}: a few questions and a new short clip.`
          : "A quick check-in: a few questions and a new short clip."
      }
    >
      <CheckInFlow
        petState={{ pet, activePlan: plan, latestCheckIn }}
        plan={plan}
        questions={questionsFor(rules, pet.species).map(
          ({ code, question }) => ({ code, question }),
        )}
        checkInId={viewer.kind === "owner" ? (nextCheckIn?.id ?? null) : null}
        results={{
          better: mockResult(fixtures.followUp.better),
          worse: mockResult(fixtures.followUp.worse),
        }}
      />
    </Page>
  );
}
