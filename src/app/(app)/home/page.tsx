import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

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
import { formatDayAndTime } from "@/lib/format/dates";
import { createMockData } from "@/lib/mock";
import { checkInStatus } from "@/lib/types/recovery";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const now = new Date();
  // Sample data until accounts and the database are connected.
  const data = createMockData(now);
  const pet = choosePet(data.pets, (await searchParams).pet);
  if (!pet) notFound();

  const activePlan =
    data.plans.find(
      (plan) => plan.petId === pet.id && plan.status === "active",
    ) ?? null;
  const planCheckIns = data.checkIns
    .filter((checkIn) => checkIn.planId === activePlan?.id)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const latestCheckIn =
    planCheckIns.findLast((c) => c.completedAt !== null) ?? null;
  const nextCheckIn = planCheckIns.find((c) => c.completedAt === null);
  const comingUp = data.reminders
    .filter(
      (reminder) =>
        reminder.petId === pet.id && new Date(reminder.dueAt) >= now,
    )
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, 2);

  return (
    <Page mood="petWorld" title={pet.name} description={pet.breed}>
      <PetSwitcher pets={data.pets} currentId={pet.id} path="/home" />
      <LivePetAvatar
        pet={pet}
        activePlan={activePlan}
        latestCheckIn={latestCheckIn}
        className="mx-auto mt-4 max-w-sm"
      />
      <p className="mt-2 text-center text-lg font-extrabold">
        {activePlan ? `Recovering: ${activePlan.title}` : "All good today"}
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
      </div>
    </Page>
  );
}
