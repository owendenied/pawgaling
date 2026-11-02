import type { Metadata } from "next";
import { Patrick_Hand } from "next/font/google";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { GalingCelebration } from "@/components/recovery/galing-celebration";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getPetRecovery } from "@/lib/data/recovery";
import { daysFrom, formatFullDate, manilaDay } from "@/lib/format/dates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Galing!" };

// Loaded here only, for the recap card's storybook heading.
const hand = Patrick_Hand({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-patrick-hand",
});

export default async function GalingPage({
  searchParams,
}: PageProps<"/recovery/galing">) {
  const now = new Date();
  const viewer = await requireViewer();
  const query = await searchParams;
  const pet = choosePet(await getPets(), query.pet);
  if (!pet) notFound();
  const recovery = await getPetRecovery(pet.id);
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

  return (
    <div className={cn(hand.variable, "flex flex-1 flex-col")}>
      <Page
        mood="petWorld"
        title="Galing!"
        titleClassName="font-hand text-5xl font-normal"
        description={`${pet.name} is all better.`}
      >
        <GalingCelebration pet={pet} />
        <article className="mt-6 rounded-3xl border-2 border-border bg-card p-6 shadow-[0_4px_0_var(--color-border)]">
          <h2 className="font-hand text-3xl">
            {pet.name}&apos;s recovery: {plan.title}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {formatFullDate(plan.startedOn)} to {formatFullDate(endedOn)}
          </p>
          <ul className="mt-4 flex list-disc flex-col gap-1 pl-5 text-lg">
            <li>
              {days} {days === 1 ? "day" : "days"} of getting better
            </li>
            <li>
              {checkIns} {checkIns === 1 ? "check-in" : "check-ins"} done
            </li>
            {medicineIds.size > 0 && (
              <li>
                {doses} {doses === 1 ? "dose" : "doses"} marked as given
              </li>
            )}
          </ul>
          <p className="mt-4">
            Galing, {pet.name}! Keep up the regular checkups, and see a vet if
            anything comes back.
          </p>
        </article>
        <Link
          href={`/journal?pet=${pet.id}`}
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          See {pet.name}&apos;s journal
        </Link>
      </Page>
    </div>
  );
}
