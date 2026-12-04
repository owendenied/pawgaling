import { CalendarDays, ClipboardCheck, Pill } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { ScreenMood } from "@/components/design/screen-mood";
import { GalingView } from "@/components/lambing/galing-view";
import { GalingCelebration } from "@/components/recovery/galing-celebration";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { StatTile } from "@/components/ui/stat-tile";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { mockRecap } from "@/lib/ai/pipelines/recovery-recap";
import { getLanguage } from "@/lib/copy/language";
import { getLook } from "@/lib/design/get-look";
import { touches } from "@/lib/copy/touches";
import { getPetRecovery } from "@/lib/data/recovery";
import { daysFrom, formatFullDate, manilaDay } from "@/lib/format/dates";
import { skyAt } from "@/lib/format/time-of-day";
import { buildRecap } from "@/lib/safety/finalize";

export async function generateMetadata(): Promise<Metadata> {
  return { title: touches.allBetter(await getLanguage()) };
}

export default async function GalingPage({
  searchParams,
}: PageProps<"/recovery/galing">) {
  const now = new Date();
  const viewer = await requireViewer();
  const query = await searchParams;
  const pet = choosePet(await getPets(), query.pet);
  if (!pet) notFound();
  const [recovery, language, look] = await Promise.all([
    getPetRecovery(pet.id),
    getLanguage(),
    getLook(),
  ]);
  const plan = recovery.plans.find((item) => item.id === query.plan);
  // Owners celebrate a plan they marked as recovered; the demo saves
  // nothing, so its sample plan is still active.
  if (!plan || (viewer.kind === "owner" && plan.status !== "recovered")) {
    redirect(`/recovery?pet=${pet.id}`);
  }

  const endedOn = plan.endedOn ?? manilaDay(now);
  // Both the first and the last day count.
  const days =
    daysFrom(new Date(`${plan.startedOn}T12:00:00+08:00`), endedOn) + 1;
  const checkIns = recovery.checkIns.filter(
    (item) => item.planId === plan.id && item.completedAt,
  ).length;
  const medicineIds = new Set(
    recovery.medications
      .filter((item) => item.planId === plan.id)
      .map((item) => item.id),
  );
  const doses = recovery.doseLogs.filter((log) =>
    medicineIds.has(log.medicationId),
  ).length;
  // The demo saves nothing, so it shows the recorded recap, finalized the
  // same way as a saved one.
  const recap =
    plan.recap ?? (viewer.kind === "demo" ? buildRecap(mockRecap()) : null);
  const closing = `${touches.wellDone(language, pet.name)} Keep up the regular checkups, and see a vet if anything comes back.`;

  if (look === "lambing")
    return (
      <GalingView
        petId={pet.id}
        petName={pet.name}
        cheer={touches.allBetter(language)}
        headline={touches.allBetterLine(language, pet.name)}
        days={days}
        checkIns={checkIns}
        doses={medicineIds.size > 0 ? doses : null}
        planTitle={plan.title}
        dates={`${formatFullDate(plan.startedOn)} to ${formatFullDate(endedOn)}`}
        recap={
          recap && {
            story: recap.ai.story,
            highlights: recap.ai.highlights,
            disclaimer: recap.disclaimer,
          }
        }
        closing={closing}
      />
    );

  return (
    <ScreenMood mood="petWorld">
      {/* The shared page frame, so the left edge matches every screen. */}
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 lg:py-10">
        <div className="w-full max-w-3xl">
          {/* The pet celebrating in its own room, the headline on the
            room's plate. */}
          <GalingCelebration
            pet={pet}
            sky={skyAt(now)}
            plate={
              <div className="inline-block rounded-2xl bg-snow/90 px-4 py-2.5">
                <h1 className="type-celebrate text-ink">
                  {touches.allBetter(language)}
                </h1>
                <p className="mt-0.5 text-[17px] font-bold text-mango-ink">
                  {touches.allBetterLine(language, pet.name)}
                </p>
              </div>
            }
          />

          <div
            className={
              medicineIds.size > 0
                ? "mt-6 grid grid-cols-3 gap-3"
                : "mt-6 grid grid-cols-2 gap-3"
            }
          >
            <StatTile
              label="Days"
              value={days}
              tone="mango"
              icon={<CalendarDays />}
            />
            <StatTile
              label="Check-ins"
              value={checkIns}
              tone="calamansi"
              icon={<ClipboardCheck />}
              delay={0.15}
            />
            {medicineIds.size > 0 && (
              <StatTile
                label="Doses"
                value={doses}
                tone="sky"
                icon={<Pill />}
                delay={0.3}
              />
            )}
          </div>

          <article className="mt-6 surface p-5 md:p-7">
            {recap && <p className="type-section text-ink">{recap.ai.title}</p>}
            <h2
              className={
                recap
                  ? "mt-1 type-option text-ink-soft"
                  : "type-section text-ink"
              }
            >
              {pet.name}&apos;s recovery: {plan.title}
            </h2>
            <p className="mt-1 type-caption text-muted">
              {formatFullDate(plan.startedOn)} to {formatFullDate(endedOn)}
            </p>
            {recap && (
              <>
                <p className="mt-4 type-body">{recap.ai.story}</p>
                <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
                  {recap.ai.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-4 type-body">{closing}</p>
            {recap && (
              <div className="mt-5 border-t-2 border-line pt-4">
                <ResultDisclaimer disclaimer={recap.disclaimer} />
              </div>
            )}
          </article>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href={`/home?pet=${pet.id}`}
              className={buttonVariants({
                size: "lg",
                className: "w-full sm:w-auto sm:min-w-48",
              })}
            >
              Back to {pet.name}
            </Link>
            <Link
              href={`/journal?pet=${pet.id}`}
              className="self-center rounded-lg px-2 py-2 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              See {pet.name}&apos;s journal
            </Link>
          </div>
        </div>
      </div>
    </ScreenMood>
  );
}
