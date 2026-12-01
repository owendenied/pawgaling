import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { DemoButton } from "@/components/landing/demo-button";
import { DuoHeroStage } from "@/components/landing/duo-hero-stage";
import {
  CheckScreen,
  MeetScreen,
  TimelineScreen,
} from "@/components/landing/feature-screens";
import { LandingHeader } from "@/components/landing/landing-header";
import { PhoneFrame } from "@/components/landing/phone-frame";
import { Reveal } from "@/components/landing/reveal";
import { WaveFinale } from "@/components/landing/wave-finale";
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

const RISE = "animate-fade-up reduce-motion:animate-fade-in";
const rise = (index: number): CSSProperties => ({
  animationDelay: `${index * 40}ms`,
});

const FOOTER_LINK =
  "inline-flex min-h-11 items-center rounded-lg text-sm font-extrabold tracking-[0.04em] text-white/95 uppercase underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid";

/**
 * Duolingo-inspired Landing Page using Pawgaling's brand tokens and local
 * Philippine pet-care quirks:
 * 1. Sticky Header + Pure-white 2-column Hero Fold
 * 2. Three clean alternating Feature Rows (from main, zero divider lines)
 * 3. Dark Ink vet-safety showcase ("Every path leads to a vet")
 * 4. Sweeping ube Wave Finale ("Say hello to Bantay") into the ube Footer
 */
export default function LandingPage() {
  const { pets } = createMockData();
  const bantay = pets.find((item) => item.id === MOCK_IDS.pets.bantay);
  const mingming = pets.find((item) => item.id === MOCK_IDS.pets.mingming);
  const bantayTraits = bantay
    ? { species: bantay.species, ...bantay.traits }
    : undefined;
  const mingmingTraits = mingming
    ? { species: mingming.species, ...mingming.traits }
    : undefined;

  return (
    <ScreenMood mood="petWorld" className="min-h-dvh bg-snow">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-snow px-4 py-2 font-extrabold text-ube focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <LandingHeader watchId="hero-actions" />

      <main id="main">
        {/* SECTION 1: Pure White Duolingo Hero Fold */}
        <section
          aria-labelledby="landing-title"
          className="flex flex-col justify-center bg-snow lg:min-h-[calc(100dvh-76px)]"
        >
          <div className="mx-auto grid w-full max-w-[1120px] items-center gap-8 px-4 py-10 md:px-8 lg:grid-cols-[1.15fr_0.95fr] lg:gap-12 lg:py-12">
            <DuoHeroStage />

            <div className="mx-auto flex w-full max-w-[420px] flex-col items-center text-center">
              <h1
                id="landing-title"
                className={cn(
                  "font-heading text-[32px] leading-[1.14] font-bold text-ink sm:text-[38px] lg:text-[40px]",
                  RISE,
                )}
                style={rise(0)}
              >
                For the days between vet visits.
              </h1>
              <p
                className={cn(
                  "mt-3 max-w-[34ch] text-[16px] leading-relaxed font-semibold text-muted",
                  RISE,
                )}
                style={rise(1)}
              >
                One photo of your dog or cat becomes a daily care companion.
              </p>

              <div
                id="hero-actions"
                className={cn(
                  "mt-7 flex w-full max-w-[330px] flex-col gap-3",
                  RISE,
                )}
                style={rise(2)}
              >
                <Link
                  href="/home"
                  className={buttonVariants({
                    size: "lg",
                    className:
                      "w-full text-[15px] tracking-[0.06em] uppercase [--depth:5px]",
                  })}
                >
                  Open Pawgaling
                </Link>
                <form action={startDemo}>
                  <DemoButton
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                      className:
                        "w-full text-[15px] tracking-[0.06em] text-sky-ink uppercase [--depth:4px]",
                    })}
                  >
                    Or try it with a sample pet
                  </DemoButton>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: 3 Feature Rows from main (tinted rounded phone panels, no divider lines) */}
        <div id="how-it-works" className="scroll-mt-20">
          <Feature
            slot="landing-feature-meet"
            title={
              <>
                <Band className="bg-mango">Meet</Band> your pet.
              </>
            }
            copy="One photo becomes your pet: same coat, same ears, same tail. It mirrors how they're doing, day to day."
            panel="bg-mango-tint"
          >
            {mingmingTraits && (
              <PhoneFrame label="A phone showing Mingming, a sample cat drawn from one photo, saying hello">
                <MeetScreen pet={mingmingTraits} />
              </PhoneFrame>
            )}
          </Feature>
          <Feature
            flip
            slot="landing-feature-check"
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
            slot="landing-feature-recovery"
            title={
              <>
                Get <Band className="bg-calamansi">better</Band> together.
              </>
            }
            copy="Check-ins laid out on a timeline of the recovery, reminders for what's due, and a summary to bring to your vet."
            panel="bg-calamansi-tint"
          >
            <PhoneFrame label="A phone showing day 3 of a recovery on a timeline, this week's doses, a three-day streak and a deworming reminder">
              <TimelineScreen pet={bantayTraits} />
            </PhoneFrame>
          </Feature>
        </div>

        {/* SECTION 3: Dark Ink Vet-Safety Showcase (from main) */}
        <section
          id="safety"
          aria-labelledby="safety-title"
          className="scroll-mt-16 bg-ink px-4 py-16 md:px-8 lg:py-24"
        >
          <Reveal className="mx-auto max-w-[880px] text-center">
            <h2
              id="safety-title"
              className="text-[34px] leading-[1.08] font-bold text-white lg:text-[48px]"
            >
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
            <Link
              href="/safety"
              className="mt-6 inline-flex min-h-11 items-center rounded-lg text-[17px] font-extrabold text-white underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid"
            >
              See the rules at work
            </Link>
          </Reveal>
        </section>

        {/* SECTION 4: Iconic Duolingo Sweeping Wave Finale */}
        <WaveFinale />
      </main>

      {/* SECTION 5: Seamless Ube Footer */}
      <footer className="relative z-10 -mt-1 bg-ube px-4 pt-9 pb-12 text-white md:px-8">
        <div className="mx-auto flex max-w-[1080px] flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
          <Wordmark tone="white" className="text-[32px]" />
          <div className="flex max-w-[640px] flex-col gap-4">
            <p className="text-[15px] leading-relaxed font-semibold text-white/95">
              Pawgaling supports, but does not replace, care from a licensed
              veterinarian. It doesn&apos;t diagnose illness, prescribe
              treatment, or replace checkups, vaccines or medicine from your
              vet.
            </p>
            <nav aria-label="Site">
              <ul className="flex flex-wrap gap-x-6 gap-y-1">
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
 * A feature section from main: one headline and a few lines of copy beside one
 * picture (a phone on a tinted panel), alternating sides on desktop.
 */
function Feature({
  slot,
  title,
  copy,
  panel,
  flip = false,
  children,
}: {
  slot: string;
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
          <h2 className="text-[34px] leading-[1.08] font-bold lg:text-[48px]">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-[26em] type-body lg:mx-0 lg:text-[19px]">
            {copy}
          </p>
        </div>
        <div
          data-asset-slot={slot}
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
