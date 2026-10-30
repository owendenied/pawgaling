import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { DoseTracker } from "@/components/recovery/dose-tracker";
import { EndPlanButtons } from "@/components/recovery/end-plan-buttons";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { formatDay, formatDayAndTime } from "@/lib/format/dates";
import { checkInStatus } from "@/lib/types/recovery";

export const metadata: Metadata = { title: "Recovery plan" };

const TRENDS = { better: "Better", same: "About the same", worse: "Worse" };

export default async function RecoveryPage({
  searchParams,
}: PageProps<"/recovery">) {
  const now = new Date();
  const viewer = await requireViewer();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) notFound();
  const recovery = await getPetRecovery(pet.id);
  const {
    plan,
    checkIns,
    latestCheckIn,
    nextCheckIn: next,
    medications,
  } = activeRecovery(recovery);

  if (!plan) {
    return (
      <Page mood="petWorld" title="Recovery plan">
        <PetSwitcher pets={pets} currentId={pet.id} path="/recovery" />
        <p className="mt-6 text-lg">
          {pet.name} has no recovery plan right now.
        </p>
        <Link
          href={`/check?pet=${pet.id}`}
          className={buttonVariants({ className: "mt-4" })}
        >
          Check symptoms
        </Link>
      </Page>
    );
  }

  const done = checkIns.filter((checkIn) => checkIn.completedAt).reverse();

  return (
    <Page
      mood="petWorld"
      title={`Pagaling ka, ${pet.name}!`}
      description={`Recovery plan: ${plan.title}`}
    >
      <PetSwitcher pets={pets} currentId={pet.id} path="/recovery" />
      <LivePetAvatar
        pet={pet}
        activePlan={plan}
        latestCheckIn={latestCheckIn}
        className="mx-auto mt-4 max-w-xs"
      />
      <div className="mt-6 flex flex-col gap-6">
        <Card>
          <CardHeader className="justify-items-start">
            <UrgencyBadge urgency={plan.urgency} />
            <p className="text-muted-foreground">
              Started {formatDay(plan.startedOn, now)}
            </p>
          </CardHeader>
          {next && (
            <CardContent>
              {checkInStatus(next, now) === "missed"
                ? `A check-in was due ${formatDayAndTime(next.dueAt, now)}. Do it when you can.`
                : `Next check-in: ${formatDayAndTime(next.dueAt, now)}`}
            </CardContent>
          )}
          <CardContent>
            <h2 className="text-lg font-extrabold">
              {plan.urgency === "monitor"
                ? "See a vet if:"
                : "Go to a vet now if:"}
            </h2>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
              {plan.watchFor.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Link
              href={`/recovery/check-in?pet=${pet.id}`}
              className={buttonVariants()}
            >
              Do the check-in
            </Link>
          </CardFooter>
        </Card>

        <section aria-labelledby="medicines" className="flex flex-col gap-4">
          <h2 id="medicines" className="text-2xl font-extrabold">
            Medicines from your vet
          </h2>
          {medications.length === 0 && (
            <p className="text-muted-foreground">
              If your vet prescribed a medicine, add it here for dose reminders
              and a streak.
            </p>
          )}
          {medications.map((medication) => (
            <DoseTracker
              key={medication.id}
              medication={medication}
              logs={recovery.doseLogs
                .filter((log) => log.medicationId === medication.id)
                .map((log) => log.scheduledFor)}
              nowIso={now.toISOString()}
              saving={viewer.kind === "owner"}
            />
          ))}
          {viewer.kind === "owner" && (
            <Link
              href={`/recovery/medicines/new?pet=${pet.id}`}
              className={buttonVariants({
                variant: "secondary",
                className: "self-start",
              })}
            >
              Add a medicine from your vet
            </Link>
          )}
        </section>

        <section aria-labelledby="past-check-ins">
          <h2 id="past-check-ins" className="text-2xl font-extrabold">
            Check-ins so far
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {done.map((checkIn) => (
              <li
                key={checkIn.id}
                className="rounded-2xl border-2 border-border bg-card p-4"
              >
                <p className="font-extrabold">
                  {checkIn.result?.ai
                    ? TRENDS[checkIn.result.ai.trend]
                    : "Done"}{" "}
                  · {formatDay(checkIn.completedAt ?? checkIn.dueAt, now)}
                </p>
                <p className="text-muted-foreground">
                  {checkIn.result?.ai?.summary}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <EndPlanButtons
          planId={plan.id}
          petId={pet.id}
          petName={pet.name}
          saving={viewer.kind === "owner"}
        />

        <Card>
          <CardHeader>
            <CardTitle>For the vet</CardTitle>
          </CardHeader>
          <CardFooter>
            <Link
              href={`/summary/${plan.id}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              Make a vet summary
            </Link>
          </CardFooter>
        </Card>
      </div>
    </Page>
  );
}
