import {
  CircleCheck,
  HeartPulse,
  PawPrint,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import Link from "next/link";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS } from "@/components/avatar/types";
import { buttonVariants } from "@/components/ui/button";
import { startDemo } from "@/lib/auth/actions";
import { createMockData, MOCK_IDS } from "@/lib/mock";

const STEPS = [
  {
    icon: PawPrint,
    title: "Meet their avatar",
    text: "Add a photo and your pet becomes a living avatar that shows how they're doing.",
  },
  {
    icon: Stethoscope,
    title: "Check what's wrong",
    text: "Record a short video, describe it in English, Filipino or Taglish, and tap where it hurts. You'll know how soon to see a vet.",
  },
  {
    icon: HeartPulse,
    title: "Follow up",
    text: "Quick check-ins track the recovery, and reminders keep medicine and vaccines on time, exactly as your vet prescribed.",
  },
  {
    icon: Sparkles,
    title: "Watch them recover",
    text: "The avatar heals as your pet heals. Galing!",
  },
];

const PROMISES = [
  "Never tells you a vet isn't needed",
  "Never suggests medicine or doses",
  "Sends emergencies straight to a vet",
  "Makes a summary to bring to the clinic",
];

export default function LandingPage() {
  const pet = createMockData().pets.find(
    (item) => item.id === MOCK_IDS.pets.bantay,
  );

  return (
    <div className="min-h-dvh bg-paper">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="text-2xl font-extrabold text-ube">Pawgaling</span>
        <div className="flex items-center gap-1">
          <form action={startDemo}>
            <button
              type="submit"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Try the demo
            </button>
          </form>
          <Link
            href="/sign-in"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Sign in
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-8 px-4 pt-4 pb-12 md:grid-cols-2 md:pt-12">
          <div>
            <h1 className="text-4xl font-extrabold md:text-5xl">
              For the days between vet visits.
            </h1>
            <p className="mt-4 text-lg">
              Pawgaling helps Filipino pet owners notice problems early, keep
              their dog&apos;s or cat&apos;s health records in one place, and
              arrive at the vet prepared.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Pawgaling supports, but does not replace, care from a licensed
              veterinarian.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                Get started
              </Link>
              {/* A form, not a link: prefetching a link would start the demo. */}
              <form action={startDemo} className="flex flex-col">
                <button
                  type="submit"
                  className={buttonVariants({
                    size: "lg",
                    variant: "secondary",
                  })}
                >
                  Try with a sample pet
                </button>
              </form>
            </div>
          </div>
          {pet && (
            <PetAvatar
              species={pet.species}
              {...pet.traits}
              health={100}
              energy={90}
              mood={AVATAR_MOODS.happy}
              bandage={0}
              examined={false}
              aria-label="Bantay, a sample Aspin, looking happy"
              className="mx-auto max-w-sm"
            />
          )}
        </section>

        <section
          aria-labelledby="how-it-works"
          className="border-y-2 border-border bg-card"
        >
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h2 id="how-it-works" className="text-3xl font-extrabold">
              How it works
            </h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="rounded-3xl border-2 border-border bg-cream p-5"
                >
                  <Icon aria-hidden className="size-8 text-ube" />
                  <h3 className="mt-3 text-lg font-extrabold">
                    {index + 1}. {title}
                  </h3>
                  <p className="mt-1 text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="promise"
          className="mx-auto max-w-5xl px-4 py-12"
        >
          <h2 id="promise" className="text-3xl font-extrabold">
            Every path leads to a vet
          </h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex gap-3 text-lg">
                <CircleCheck
                  aria-hidden
                  className="mt-1 size-5 shrink-0 text-calamansi"
                />
                {promise}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t-2 border-border px-4 py-8 text-center text-sm text-muted-foreground">
        <p>
          Pawgaling is a companion to veterinary care. It doesn&apos;t diagnose
          illness, prescribe treatment, or replace checkups, vaccines or
          medicine from your vet.
        </p>
        <p className="mt-3">
          <Link
            href="/privacy"
            className="font-extrabold text-ube underline underline-offset-4"
          >
            Privacy notice
          </Link>
        </p>
      </footer>
    </div>
  );
}
