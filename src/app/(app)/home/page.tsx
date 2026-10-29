import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getPetRecords, getPets, getRecovery } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { formatDayAndTime } from "@/lib/format/dates";
import { recentCheck } from "@/lib/types/check";
import { checkInStatus } from "@/lib/types/recovery";
import type { Urgency } from "@/lib/types/urgency";

export const metadata: Metadata = { title: "Home" };

// Under the avatar when the latest check, not a recovery plan, sets its mood.
const AFTER_CHECK: Record<Urgency, (name: string) => string> = {
  go_now: (name) => `${name} needs a vet now`,
  see_vet_soon: (name) => `${name} should see a vet soon`,
  monitor: (name) => `Keeping an eye on ${name}`,
};

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  // A new owner meets their own pet first.
  if (!pet) redirect("/onboarding");
  const [{ plans, checkIns }, { reminders }, checks] = await Promise.all([
    getRecovery(),
    getPetRecords(pet.id),
    getChecks(pet.id),
  ]);

  const activePlan =
    plans.find((plan) => plan.petId === pet.id && plan.status === "active") ??
    null;
  const planCheckIns = checkIns
    .filter((checkIn) => checkIn.planId === activePlan?.id)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const latestCheckIn =
    planCheckIns.findLast((c) => c.completedAt !== null) ?? null;
  const nextCheckIn = planCheckIns.find((c) => c.completedAt === null);
  // Without a recovery plan, the avatar mirrors the latest check.
  const latestCheck = activePlan ? null : recentCheck(checks, now);
  const comingUp = reminders
    .filter((reminder) => new Date(reminder.dueAt) >= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, 2);

  return (
    <Page mood="petWorld" title={pet.name} description={pet.breed}>
      <PetSwitcher pets={pets} currentId={pet.id} path="/home" />
      <LivePetAvatar
        pet={pet}
        activePlan={activePlan}
        latestCheckIn={latestCheckIn}
        recentCheck={latestCheck}
        className="mx-auto mt-4 max-w-sm"
      />
      <p className="mt-2 text-center text-lg font-extrabold">
        {activePlan
          ? `Recovering: ${activePlan.title}`
          : latestCheck?.result
            ? AFTER_CHECK[latestCheck.result.urgency](pet.name)
            : "All good today"}
      </p>

      <div className="mt-6 flex flex-col gap-6">
        {activePlan && (
          <Card>
            <CardHeader>
              <CardTitle>Pagaling ka, {pet.name}!</CardTitle>
              <CardDescription>
                Recovery plan: {activePlan.title}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <UrgencyBadge urgency={activePlan.urgency} />
              {nextCheckIn &&
                (checkInStatus(nextCheckIn, now) === "missed" ? (
                  <p>
                    A check-in was due{" "}
                    {formatDayAndTime(nextCheckIn.dueAt, now)}. Do it when you
                    can.
                  </p>
                ) : (
                  <p>
                    Next check-in: {formatDayAndTime(nextCheckIn.dueAt, now)}
                  </p>
                ))}
            </CardContent>
            <CardFooter>
              <Link
                href="/recovery"
                className={buttonVariants({ variant: "secondary" })}
              >
                Open the recovery plan
              </Link>
            </CardFooter>
          </Card>
        )}

        {latestCheck?.result && (
          <Card>
            <CardHeader>
              <CardTitle>Latest check</CardTitle>
              <CardDescription>
                {formatDayAndTime(latestCheck.createdAt, now)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-start gap-3">
              <UrgencyBadge urgency={latestCheck.result.urgency} />
              <p>
                {latestCheck.result.ai?.summary ??
                  latestCheck.result.redFlagMatches[0]?.message}
              </p>
            </CardContent>
            <CardFooter>
              <Link
                href={`/check/${latestCheck.id}`}
                className={buttonVariants({ variant: "secondary" })}
              >
                See the result
              </Link>
            </CardFooter>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Coming up</CardTitle>
          </CardHeader>
          <CardContent>
            {comingUp.length === 0 ? (
              <p className="text-muted-foreground">Nothing due soon.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {comingUp.map((reminder) => (
                  <li key={reminder.id}>
                    <p className="font-extrabold">{reminder.title}</p>
                    <p className="text-muted-foreground">
                      {formatDayAndTime(reminder.dueAt, now)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
          <CardFooter>
            <Link
              href={`/records?pet=${pet.id}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              See all records
            </Link>
          </CardFooter>
        </Card>

        <Link href="/check" className={buttonVariants({ size: "lg" })}>
          Check symptoms
        </Link>
        <Link
          href="/onboarding"
          className={buttonVariants({ variant: "secondary" })}
        >
          Add another pet
        </Link>
      </div>
    </Page>
  );
}
