import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createMockData, MOCK_IDS } from "@/lib/mock";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  // Sample data until accounts and the database are connected.
  const data = createMockData();
  const pet = data.pets.find((item) => item.id === MOCK_IDS.pets.bantay);
  if (!pet) notFound();

  const activePlan =
    data.plans.find(
      (plan) => plan.petId === pet.id && plan.status === "active",
    ) ?? null;
  const latestCheckIn =
    data.checkIns
      .filter(
        (checkIn) =>
          checkIn.planId === activePlan?.id && checkIn.completedAt !== null,
      )
      .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
      .at(0) ?? null;

  return (
    <Page mood="petWorld" title={pet.name} description={pet.breed}>
      <LivePetAvatar
        pet={pet}
        activePlan={activePlan}
        latestCheckIn={latestCheckIn}
        className="mx-auto max-w-sm"
      />
      <div className="mt-8 flex flex-col gap-6">
        {activePlan && (
          <Card>
            <CardHeader>
              <CardTitle>Pagaling ka, {pet.name}!</CardTitle>
              <CardDescription>
                Recovery plan: {activePlan.title}
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Link
                href="/recovery"
                className={buttonVariants({ variant: "secondary" })}
              >
                See the recovery plan
              </Link>
            </CardFooter>
          </Card>
        )}
        <Link href="/check" className={buttonVariants({ size: "lg" })}>
          Check symptoms
        </Link>
      </div>
    </Page>
  );
}
