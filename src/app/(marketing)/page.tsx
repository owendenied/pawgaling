import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS } from "@/components/avatar/types";
import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { BanigMat } from "@/components/home/room-art";
import { AndroidNote } from "@/components/landing/android-note";
import { DemoButton } from "@/components/landing/demo-button";
import {
  CheckScreen,
  MeetScreen,
  TimelineScreen,
} from "@/components/landing/feature-screens";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingRoom } from "@/components/landing/landing-room";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { Reveal } from "@/components/landing/reveal";
import { buttonVariants } from "@/components/ui/button";
import { Tick } from "@/components/ui/option-card";
import { startDemo } from "@/lib/auth/actions";
import { createMockData, MOCK_IDS } from "@/lib/mock";
import { cn } from "@/lib/utils";

const PROMISES = [
  "Never tells you a vet isn't needed",
  "Never suggests medicine or doses",
  "Sends you straight to a vet in an emergency",
  "Makes a summary to bring to the clinic",
];

// The hero's lines rise one after another, 40ms apart; with reduced
// motion they only fade.
const RISE = "animate-fade-up reduce-motion:animate-fade-in";
const rise = (index: number): CSSProperties => ({
  animationDelay: `${index * 40}ms`,
});

// White on the ube footer, where an ube focus ring would disappear.
const FOOTER_LINK =
  "inline-flex min-h-11 items-center rounded-lg font-extrabold text-white underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid";

const SECTION_TITLE = "text-[34px] leading-[1.08] font-bold lg:text-[48px]";

/**
 * The landing page, for visitors who aren't signed in (owners go straight
 * to Home). The hero says what Pawgaling is for and offers two ways in;
 * three sections show the product itself, in drawn phones; the ink band
 * makes the safety promise; the page ends on the sample pet.
 */
export default function LandingPage() {
  const { pets } = createMockData();
  const bantay = pets.find((item) => item.id === MOCK_IDS.pets.bantay);
  const mingming = pets.find((item) => item.id === MOCK_IDS.pets.mingming);

  return (
    <ScreenMood mood="petWorld" className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-snow px-4 py-2 font-extrabold text-ube focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <LandingHeader watchId="hero-actions" />

      <main id="main">
        {/* The fold on desktop: the room on one side, the words on the
            other. On phones the room comes first. */}
        <section
          aria-labelledby="landing-title"
          className="mx-auto grid max-w-[1180px] items-center gap-8 px-4 pt-2 pb-16 md:px-8 lg:min-h-[calc(100dvh-76px)] lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-4 lg:pb-14"
        >
          {bantay && (
            <LandingRoom
              pet={{ species: bantay.species, ...bantay.traits }}
              className="mx-auto w-full max-w-[540px] lg:max-w-none"
            />
          )}
          <div className="mx-auto flex w-full max-w-[460px] flex-col items-center text-center">
            <h1
              id="landing-title"
              className={cn("type-display text-ink", RISE)}
              style={rise(0)}
            >
              For the days between vet visits.
            </h1>
            <p
              className={cn("mt-4 type-body lg:mt-5 lg:text-[19px]", RISE)}
              style={rise(1)}
            >
              One photo of your dog or cat becomes a little companion that helps
              you notice problems early and walk into the clinic prepared.
            </p>
            <div
              id="hero-actions"
              className={cn(
                "mt-8 flex w-full max-w-[340px] flex-col gap-3.5",
                RISE,
              )}
              style={rise(2)}
            >
              <Link
                href="/home"
                className={buttonVariants({
                  size: "lg",
                  className: "w-full [--depth:6px]",
                })}
              >
                Open Pawgaling
              </Link>
              {/* A form, not a link: prefetching a link would start the
                  demo. */}
              <form action={startDemo}>
                <DemoButton
                  className={buttonVariants({
                    variant: "secondary",
                    size: "lg",
                    className: "w-full",
                  })}
                >
                  Or try it with a sample pet
                </DemoButton>
              </form>
            </div>
          </div>
        </section>

        <div id="how-it-works" className="scroll-mt-20">
          <Feature
            title={
              <>
                <Band className="bg-mango">Meet</Band> your pet.
              </>
            }
            copy="One photo becomes your pet: same coat, same ears, same tail. It mirrors how they're doing, day to day."
            panel="bg-mango-tint"
          >
            {mingming && (
              <PhoneFrame label="A phone showing Mingming, a sample cat drawn from one photo, saying hello">
                <MeetScreen
                  pet={{ species: mingming.species, ...mingming.traits }}
                />
              </PhoneFrame>
            )}
          </Feature>
          <Feature
            flip
            title={
              <>
                <Band className="bg-papaya">Check</Band> together.
              </>
            }
            copy="Something seems off? Answer a few questions, add a short video or a voice note in English, Filipino or Taglish, and know how soon to see your vet."
            panel="bg-papaya-tint"
          >
            <PhoneFrame label="A phone showing a check's question, What did you notice?, with Not eating picked">
              <CheckScreen />
            </PhoneFrame>
          </Feature>
          <Feature
            title={
              <>
                Get <Band className="bg-calamansi">better</Band> together.
              </>
            }
            copy="Check-ins laid out on a timeline of the recovery, reminders for what's due, and a summary to bring to your vet."
            panel="bg-calamansi-tint"
          >
            <PhoneFrame label="A phone showing day 3 of a recovery on a timeline, this week's doses, a three-day streak and a deworming reminder">
              <TimelineScreen
                pet={bantay && { species: bantay.species, ...bantay.traits }}
              />
            </PhoneFrame>
          </Feature>
        </div>

        <section
          id="safety"
          aria-labelledby="safety-title"
          className="scroll-mt-16 bg-ink px-4 py-16 md:px-8 lg:py-24"
        >
          <Reveal className="mx-auto max-w-[880px] text-center">
            <h2 id="safety-title" className={cn(SECTION_TITLE, "text-white")}>
              Every path leads to a vet
            </h2>
            <p className="mx-auto mt-4 max-w-[34em] text-[17px] leading-relaxed font-medium text-white lg:text-[19px]">
              Pawgaling helps you notice, keep track and prepare. It
              doesn&apos;t diagnose, and it never takes the vet&apos;s place.
            </p>
            <ul className="mt-10 grid gap-3 text-left sm:grid-cols-2 lg:gap-4">
              {PROMISES.map((promise) => (
                <li
                  key={promise}
                  className="flex min-h-[72px] items-center gap-4 rounded-card border-2 border-ink-soft px-4 py-3 text-[17px] leading-snug font-bold text-white"
                >
                  <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-calamansi text-ink"
                  >
                    <Tick className="size-6" />
                  </span>
                  {promise}
                </li>
              ))}
            </ul>
            <p className="mx-auto mt-10 max-w-[24em] font-heading text-[22px] leading-snug font-semibold text-mango lg:text-[26px]">
              A companion to veterinary care, never a replacement for it.
            </p>
          </Reveal>
        </section>

        <section
          aria-labelledby="closing-title"
          className="mx-auto max-w-[1180px] px-4 pt-16 pb-20 md:px-8 lg:pt-24 lg:pb-28"
        >
          <Reveal className="flex flex-col items-center text-center">
            {bantay && (
              <div className="relative h-[190px] w-[300px]">
                <BanigMat className="absolute bottom-0 left-1/2 w-full -translate-x-1/2" />
                <PetAvatar
                  species={bantay.species}
                  {...bantay.traits}
                  health={100}
                  energy={90}
                  mood={AVATAR_MOODS.happy}
                  bandage={0}
                  examined={false}
                  aria-label="Bantay, a sample Aspin, standing on a woven mat"
                  className="absolute bottom-3 left-1/2 w-[220px] -translate-x-1/2"
                />
              </div>
            )}
            <h2 id="closing-title" className={cn(SECTION_TITLE, "mt-8")}>
              Say hello to Bantay
            </h2>
            <p className="mt-3 max-w-[30em] type-body">
              Try everything with a sample pet. Nothing is saved, and you can
              make an account later.
            </p>
            <form action={startDemo} className="mt-8 w-full max-w-[340px]">
              <DemoButton
                className={buttonVariants({
                  size: "lg",
                  className: "w-full",
                })}
              >
                Try it with a sample pet
              </DemoButton>
            </form>

            {/* Taking it along, moved down from the hero. */}
            <div className="mt-16 flex w-full max-w-[640px] flex-col items-center gap-3 border-t-2 border-line pt-10">
              <AndroidNote />
              <p className="type-caption text-muted">
                On an iPhone? Open Pawgaling in Safari and add it to your Home
                Screen.
              </p>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="bg-ube px-4 pt-12 pb-10 text-white md:px-8">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
          <Wordmark tone="white" className="text-[34px]" />
          <div className="flex max-w-[640px] flex-col gap-4">
            <p className="text-[15px] leading-relaxed font-semibold">
              Pawgaling supports, but does not replace, care from a licensed
              veterinarian. It doesn&apos;t diagnose illness, prescribe
              treatment, or replace checkups, vaccines or medicine from your
              vet.
            </p>
            <nav aria-label="Site">
              <ul className="flex flex-wrap gap-x-6">
                <li>
                  <a href="#how-it-works" className={FOOTER_LINK}>
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#safety" className={FOOTER_LINK}>
                    Safety
                  </a>
                </li>
                <li>
                  <Link href="/privacy" className={FOOTER_LINK}>
                    Privacy notice
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </footer>
    </ScreenMood>
  );
}

/** One word of a section headline, on a flat colour band. Ink on all three. */
function Band({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn("rounded-xl box-decoration-clone px-2 text-ink", className)}
    >
      {children}
    </span>
  );
}

/**
 * A feature section: one headline and a few lines of copy beside one
 * picture (a phone on a tinted panel), alternating sides on desktop.
 */
function Feature({
  title,
  copy,
  panel,
  flip = false,
  children,
}: {
  title: ReactNode;
  copy: string;
  /** The panel's tint, matching the headline's band. */
  panel: string;
  flip?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-[1080px] px-4 py-10 md:px-8 lg:py-14">
      <Reveal className="grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
        <div
          className={cn("text-center lg:text-left", flip && "lg:order-last")}
        >
          <h2 className={SECTION_TITLE}>{title}</h2>
          <p className="mx-auto mt-4 max-w-[26em] type-body lg:mx-0 lg:text-[19px]">
            {copy}
          </p>
        </div>
        <div
          className={cn(
            "flex justify-center rounded-stage px-4 py-8 lg:py-10",
            panel,
          )}
        >
          {children}
        </div>
      </Reveal>
    </section>
  );
}
