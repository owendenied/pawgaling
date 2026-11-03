import { CircleCheck } from "lucide-react";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { AndroidNote } from "@/components/landing/android-note";
import { DemoButton } from "@/components/landing/demo-button";
import { LandingRoom } from "@/components/landing/landing-room";
import { buttonVariants } from "@/components/ui/button";
import { startDemo } from "@/lib/auth/actions";
import { createMockData, MOCK_IDS } from "@/lib/mock";
import { cn } from "@/lib/utils";

// The three steps, each with its own number color.
const STEPS = [
  {
    title: "Meet your pet",
    text: "Built from a single photo, then yours to adjust.",
    dot: "bg-mango",
  },
  {
    title: "Something's off? Check together",
    text: "A short video and a voice note, in English, Filipino or Taglish.",
    dot: "bg-papaya",
  },
  {
    title: "Get better together",
    text: "Check-ins, reminders, and a summary to bring to your vet.",
    dot: "bg-calamansi",
  },
];

const PROMISES = [
  "Never tells you a vet isn't needed",
  "Never suggests medicine or doses",
  "Sends you straight to a vet in an emergency",
  "Makes a summary to bring to the clinic",
];

// 44px tall, so each link is an easy tap even though it reads as text.
const NAV_LINK =
  "inline-flex min-h-11 items-center rounded-md font-bold text-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ube";

const TEXT_BUTTON =
  "rounded-md font-extrabold text-ube underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/**
 * The landing page, for visitors who aren't signed in (owners go straight
 * to Home). It tells the story: one photo becomes the pet, which helps
 * you notice problems, keep records and arrive at the vet prepared.
 */
export default function LandingPage() {
  const pet = createMockData().pets.find(
    (item) => item.id === MOCK_IDS.pets.bantay,
  );

  return (
    <ScreenMood mood="petWorld" className="min-h-dvh lg:bg-wall">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-card px-4 py-2 font-extrabold text-ube focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {/* Keyboard order follows the desktop row: wordmark, links, Sign in.
          On phones the links drop to their own line under the other two. */}
      <header className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-1 px-4 pt-4 pb-2 md:px-8 md:py-5">
        <Link
          href="/"
          aria-label="pawgaling, home"
          className="rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-[30px] md:text-[34px]" />
        </Link>
        <nav
          aria-label="Site"
          className="order-last w-full md:order-none md:w-auto md:flex-1"
        >
          <ul className="flex flex-wrap gap-x-6">
            <li>
              <a href="#how-it-works" className={NAV_LINK}>
                How it works
              </a>
            </li>
            <li>
              <a href="#safety" className={NAV_LINK}>
                Safety
              </a>
            </li>
            <li>
              <Link href="/privacy" className={NAV_LINK}>
                Privacy
              </Link>
            </li>
          </ul>
        </nav>
        <Link
          href="/sign-in"
          className={buttonVariants({
            variant: "secondary",
            size: "sm",
            className: "ml-auto h-11 md:ml-0",
          })}
        >
          Sign in
        </Link>
      </header>

      <main id="main">
        <section
          aria-labelledby="landing-title"
          className="mx-auto flex max-w-[1280px] flex-col gap-8 px-4 pt-2 pb-10 md:gap-10 md:px-8 md:pt-5 md:pb-12 lg:flex-row lg:items-center"
        >
          <div className="min-w-0 lg:flex-[1_1_440px]">
            <p className="text-xs font-extrabold tracking-[0.08em] text-muted uppercase md:text-sm">
              A companion for Filipino pet owners
            </p>
            <h1
              id="landing-title"
              className="mt-3 text-[44px] leading-[1.02] md:mt-3.5 md:text-[64px]"
            >
              {/* Where the headline takes three lines (phones, and desktops
                  under 1280px), balancing alone leaves one word on a line of
                  its own, so the phrases stay whole: "For the / days
                  between / vet visits." */}
              For the{" "}
              <span className="max-md:whitespace-nowrap lg:max-xl:whitespace-nowrap">
                days between
              </span>{" "}
              <span className="max-md:whitespace-nowrap lg:max-xl:whitespace-nowrap">
                vet visits.
              </span>
            </h1>
            <p className="mt-4 max-w-[30em] text-[15px] leading-[1.55] text-ink-soft md:mt-5 md:text-[18px]">
              One photo of your dog or cat becomes a little companion that
              mirrors how they&apos;re doing. Notice problems early, keep their
              records in one place, and walk into the clinic prepared.
            </p>
            {/* Full width on phones, side by side from 640px. */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-8">
              <Link
                href="/home"
                className={buttonVariants({
                  size: "lg",
                  className: "h-14 px-7 md:h-[58px]",
                })}
              >
                Open Pawgaling
              </Link>
              <AndroidNote />
            </div>
            <p className="mt-3.5 text-sm text-muted">
              On an iPhone? Open Pawgaling in Safari and add it to your Home
              Screen.
            </p>
            {/* Its own line, so nothing is left dangling where the line
                above wraps. A form, not a link: prefetching a link would
                start the demo. */}
            <form action={startDemo} className="mt-1.5 text-sm">
              {/* The padding grows the tap area; the negative margin keeps
                  the line the same height. */}
              <DemoButton className={cn(TEXT_BUTTON, "-my-2 py-2")}>
                Or try it with a sample pet
              </DemoButton>
            </form>
          </div>
          {pet && (
            <LandingRoom
              pet={{ species: pet.species, ...pet.traits }}
              className="mx-auto w-full max-w-[560px] min-w-0 lg:max-w-none lg:flex-[1_1_520px]"
            />
          )}
        </section>

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-title"
          className="mx-auto max-w-[1280px] scroll-mt-6 px-4 md:px-8"
        >
          <div className="flex flex-wrap items-start gap-x-10 gap-y-5 rounded-sheet bg-paper px-6 py-7 md:px-8">
            <div className="flex-[1_1_260px]">
              <p
                id="how-it-works-title"
                className="text-xs font-extrabold tracking-[0.08em] text-muted uppercase md:text-sm"
              >
                How it works
              </p>
              <h2 className="mt-2 text-[21px] leading-tight md:text-[22px]">
                A companion to veterinary care, never a replacement for it.
              </h2>
            </div>
            <ol className="flex flex-[3_1_600px] flex-wrap gap-x-7 gap-y-4">
              {STEPS.map(({ title, text, dot }, index) => (
                <li key={title} className="flex flex-[1_1_180px] gap-3">
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-[34px] shrink-0 items-center justify-center rounded-full font-heading text-ink",
                      dot,
                    )}
                  >
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-extrabold">{title}</span>
                    <span className="block text-sm text-muted">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="safety"
          aria-labelledby="safety-title"
          className="mx-auto max-w-[1280px] scroll-mt-6 px-4 pt-12 pb-14 md:px-8"
        >
          <h2 id="safety-title" className="text-[28px] md:text-[34px]">
            Every path leads to a vet
          </h2>
          <p className="mt-2 max-w-[38em] text-[15px] text-ink-soft md:text-[17px]">
            Pawgaling helps you notice, keep track and prepare. It doesn&apos;t
            diagnose, and it never takes the vet&apos;s place.
          </p>
          <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {PROMISES.map((promise) => (
              <li
                key={promise}
                className="flex gap-3 text-[15px] md:text-[17px]"
              >
                <CircleCheck
                  aria-hidden
                  className="mt-0.5 size-5 shrink-0 text-calamansi"
                />
                {promise}
              </li>
            ))}
          </ul>
          {/* The page ends with something to do, not only a list. */}
          <form action={startDemo} className="mt-8">
            <DemoButton
              className={buttonVariants({
                variant: "secondary",
                size: "lg",
                className: "h-14 w-full px-6 sm:w-auto",
              })}
            >
              Try it with a sample pet
            </DemoButton>
          </form>
        </section>
      </main>

      <footer className="border-t border-divider bg-paper px-4 py-8 text-center text-sm text-muted">
        <p className="mx-auto max-w-[60ch]">
          Pawgaling supports, but does not replace, care from a licensed
          veterinarian. It doesn&apos;t diagnose illness, prescribe treatment,
          or replace checkups, vaccines or medicine from your vet.
        </p>
        <p className="mt-2">
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center rounded-md font-extrabold text-ube-press underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            Privacy notice
          </Link>
        </p>
      </footer>
    </ScreenMood>
  );
}
