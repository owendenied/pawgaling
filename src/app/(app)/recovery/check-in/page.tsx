import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import {
  CheckInFlow,
  type LastTime,
} from "@/components/recovery/check-in-flow";
import {
  healingTimeline,
  type TimelineStop,
} from "@/components/recovery/timeline-model";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { fixtures } from "@/lib/ai/fixtures";
import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { requireViewer } from "@/lib/auth/viewer";
import { consentHref } from "@/lib/consent";
import { hasCurrentConsent } from "@/lib/consent-status";
import { getLanguage } from "@/lib/copy/language";
import { touches } from "@/lib/copy/touches";
import { getPets } from "@/lib/data";
import { getCheck, getCheckMediaUrls } from "@/lib/data/checks";
import { formatDayAndTime } from "@/lib/format/dates";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { healingProgress } from "@/lib/recovery/healing";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { getLook } from "@/lib/design/get-look";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import { questionsFor } from "@/lib/safety/red-flags";
import type {
  CheckIn,
  CheckInResult,
  RecoveryPlan,
} from "@/lib/types/recovery";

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

/**
 * The new look's reminder of last time, over "Compared with the last
 * check-in": the last finished check-in (or the check that started the
 * plan), its day, how it went and its clip.
 */
async function lastTimeFor(
  plan: RecoveryPlan,
  checkIns: readonly CheckIn[],
  stops: readonly TimelineStop[],
): Promise<LastTime | null> {
  const done = stops.filter((stop) => stop.state === "done").at(-1);
  if (!done) return null;
  if (done.kind === "start") {
    const source = plan.sourceCheckId
      ? await getCheck(plan.sourceCheckId)
      : null;
    const media = source ? await getCheckMediaUrls(source) : {};
    return {
      title: "The first check · Day 1",
      trend: null,
      line: source?.result?.ai?.summary ?? null,
      video: media.video ?? null,
      photo: media.photo ?? null,
    };
  }
  const checkIn = checkIns.find((item) => item.id === done.key);
  if (!checkIn) return null;
  const media = await getCheckMediaUrls(checkIn);
  return {
    title: `Last check-in · ${done.label}`,
    trend: done.trend,
    line: checkIn.result?.ai?.summary ?? null,
    video: media.video ?? null,
    photo: media.photo ?? null,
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
        description={`If ${pet.name} seems worse or you see an urgent sign, don't wait for it: start a symptom check now.`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href={`/check?pet=${pet.id}`}
            className={buttonVariants({ size: "lg" })}
          >
            Start a symptom check
          </Link>
          <Link
            href={`/recovery?pet=${pet.id}`}
            className="self-center rounded-lg px-2 py-2 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            Back to the plan
          </Link>
        </div>
      </Page>
    );
  }

  const { nextUp, stops } = healingTimeline({
    plan,
    checkIns,
    petId: pet.id,
    now,
  });
  const lastTime =
    (await getLook()) === "lambing"
      ? await lastTimeFor(plan, checkIns, stops)
      : null;

  // The flow shell takes over the screen; the urgent-signs step comes first.
  return (
    <CheckInFlow
      petState={{
        pet,
        activePlan: plan,
        latestCheckIn,
        healing: healingProgress(plan, checkIns, now),
      }}
      plan={plan}
      questions={questionsFor(rules, pet.species).map(({ code, question }) => ({
        code,
        question,
      }))}
      checkInId={viewer.kind === "owner" ? (nextCheckIn?.id ?? null) : null}
      label={nextUp.kind === "check-in" ? nextUp.title : "Check-in"}
      lastTime={lastTime}
      results={{
        better: mockResult(fixtures.followUp.better),
        worse: mockResult(fixtures.followUp.worse),
      }}
      consentFirst={
        viewer.kind === "owner" && !(await hasCurrentConsent())
          ? consentHref(`/recovery/check-in?pet=${pet.id}`)
          : null
      }
    />
  );
}
