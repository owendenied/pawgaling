import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { CheckInFlow } from "@/components/recovery/check-in-flow";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { fixtures } from "@/lib/ai/fixtures";
import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { createMockData } from "@/lib/mock";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import type { CheckInResult } from "@/lib/types/recovery";

export const metadata: Metadata = { title: "Check-in" };

// Mock mode: the recorded comparisons, in the finalized shape the UI reads.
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
  const data = createMockData();
  const pet = choosePet(data.pets, (await searchParams).pet);
  if (!pet) notFound();
  const plan = data.plans.find(
    (item) => item.petId === pet.id && item.status === "active",
  );
  if (!plan) redirect(`/recovery?pet=${pet.id}`);

  const latest = data.checkIns
    .filter((checkIn) => checkIn.planId === plan.id && checkIn.completedAt)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .at(-1);
  const source = data.checks.find((check) => check.id === plan.sourceCheckId);
  // The one question taken from the latest result's watch list.
  const watchSign =
    latest?.result?.ai?.watchFor[0] ??
    source?.result?.ai?.watchFor[0] ??
    "Anything that worries you";

  return (
    <Page
      mood="results"
      title={`Pagaling ka, ${pet.name}!`}
      description="A quick check-in: a few questions and a new short clip."
    >
      <CheckInFlow
        petState={{ pet, activePlan: plan, latestCheckIn: latest ?? null }}
        watchSign={watchSign}
        planUrgency={plan.urgency}
        results={{
          better: mockResult(fixtures.followUp.better),
          worse: mockResult(fixtures.followUp.worse),
        }}
      />
    </Page>
  );
}
