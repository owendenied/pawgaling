"use client";

import { CircleAlert } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { PawMark } from "@/components/brand/paw-mark";
import { Wordmark } from "@/components/brand/wordmark";
import {
  AVATAR_MOODS,
  type PetAvatarHandle,
  type PetAvatarTraits,
} from "@/components/avatar/types";
import { ScreenMood, useMoodTransition } from "@/components/design/screen-mood";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChoicePills } from "@/components/ui/choice-pills";
import { CHIP, CHIP_IDLE, CHIP_INTERACTIVE } from "@/components/ui/chip";
import { SCREEN_MOODS, type ScreenMood as Mood } from "@/lib/design/moods";
import { enter } from "@/lib/design/motion";
import { cn } from "@/lib/utils";
import { updatePreferences, usePreferences } from "@/lib/design/preferences";
import {
  BODY_REGION_LABELS,
  BODY_REGIONS,
  bodyRegionNumber,
  type BodyRegion,
} from "@/lib/types/body-regions";

const REGION_OPTIONS = BODY_REGIONS.map((region) => ({
  value: region,
  label: BODY_REGION_LABELS[region],
}));

// Class names are written out in full so Tailwind can find them.
const SWATCHES = [
  { name: "ink", className: "bg-ink" },
  { name: "ink-soft", className: "bg-ink-soft" },
  { name: "muted", className: "bg-muted" },
  { name: "ube", className: "bg-ube" },
  { name: "ube-edge", className: "bg-ube-edge" },
  { name: "ube-tint", className: "bg-ube-tint" },
  { name: "mango", className: "bg-mango" },
  { name: "papaya", className: "bg-papaya" },
  { name: "calamansi", className: "bg-calamansi" },
  { name: "gumamela", className: "bg-gumamela" },
  { name: "gumamela-tint", className: "bg-gumamela-tint" },
  { name: "sky-tint", className: "bg-sky-tint" },
  { name: "sky-ink", className: "bg-sky-ink" },
  { name: "mango-tint", className: "bg-mango-tint" },
  { name: "mango-ink", className: "bg-mango-ink" },
  { name: "wall", className: "bg-wall" },
  { name: "room", className: "bg-cloud" },
  { name: "paper", className: "bg-snow" },
  { name: "card", className: "bg-card" },
  { name: "line", className: "bg-line" },
  { name: "divider", className: "bg-line" },
] as const;

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "link",
] as const;

const MOOD_NAMES: Record<Mood, string> = {
  petWorld: "Pet's world",
  flow: "Flow",
  results: "Results",
  emergency: "Emergency",
};

const AVATAR_MOOD_NAMES: Record<number, string> = {
  [AVATAR_MOODS.happy]: "Happy",
  [AVATAR_MOODS.neutral]: "Neutral",
  [AVATAR_MOODS.worried]: "Worried",
  [AVATAR_MOODS.unwell]: "Unwell",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section id={title.toLowerCase()} className="mt-10 first:mt-0">
      <h2 className="mb-4 text-2xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        CHIP,
        CHIP_IDLE,
        CHIP_INTERACTIVE,
        "aria-pressed:border-ube aria-pressed:bg-ube-tint aria-pressed:text-ube-ink",
      )}
    >
      {children}
    </button>
  );
}

const noSubscribe = () => () => {};

// Reads the value from the stylesheet, so the preview can't disagree
// with globals.css.
function Swatch({ name, className }: { name: string; className: string }) {
  const hex = useSyncExternalStore(
    noSubscribe,
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue(`--color-${name}`)
        .trim(),
    () => "",
  );
  return (
    <li className="flex flex-col gap-1 text-sm">
      <span className={`h-14 rounded-2xl border-2 border-line ${className}`} />
      <span className="font-extrabold">{name}</span>
      <span className="text-muted">{hex}</span>
    </li>
  );
}

function MoodDot() {
  const transition = useMoodTransition("bouncy");
  return (
    <motion.div
      variants={enter.pop}
      initial="hidden"
      animate="shown"
      transition={transition}
      className="size-12 rounded-full bg-mango"
    />
  );
}

function MoodSample({ mood, dog }: { mood: Mood; dog: PetAvatarTraits }) {
  const [plays, setPlays] = useState(0);
  return (
    <ScreenMood
      mood={mood}
      // A frame, so the pet's-world sample shows its edges on the wall too.
      className="flex flex-col gap-4 rounded-3xl border-2 border-line p-5"
    >
      <h3 className="text-lg font-extrabold">{MOOD_NAMES[mood]}</h3>
      <div className="flex items-center gap-3">
        <MoodDot key={plays} />
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setPlays(plays + 1)}
        >
          Replay
        </Button>
      </div>
      <PetAvatar
        {...dog}
        health={100}
        energy={90}
        mood={AVATAR_MOODS.happy}
        bandage={0}
        examined={false}
        aria-label={`Sample avatar in the ${MOOD_NAMES[mood]} mood`}
        className="max-w-40"
      />
      {mood === "emergency" && (
        <p className="text-sm text-muted">The avatar steps aside.</p>
      )}
    </ScreenMood>
  );
}

function AvatarPlayground({
  dog,
  cat,
}: {
  dog: PetAvatarTraits;
  cat: PetAvatarTraits;
}) {
  const [species, setSpecies] = useState<"dog" | "cat">("dog");
  const [mood, setMood] = useState<number>(AVATAR_MOODS.happy);
  const [health, setHealth] = useState(100);
  const [energy, setEnergy] = useState(90);
  const [bandaged, setBandaged] = useState(false);
  const [examined, setExamined] = useState(false);
  const [tapped, setTapped] = useState<BodyRegion | null>(null);
  const avatar = useRef<PetAvatarHandle>(null);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
      <div>
        <PetAvatar
          ref={avatar}
          {...(species === "dog" ? dog : cat)}
          health={health}
          energy={energy}
          mood={mood}
          bandage={bandaged ? bodyRegionNumber("back_left_leg") : 0}
          examined={examined}
          aria-label="Avatar playground. Tap a body part."
          onRegionTap={setTapped}
          className="mx-auto max-w-sm"
        />
        <p aria-live="polite" className="mt-2 text-center text-muted">
          {tapped
            ? `You tapped: ${BODY_REGION_LABELS[tapped]}`
            : "Tap a body part."}
        </p>
        {/* Tap-to-point screens bring their own list for keyboards and
            screen readers; the picture can't be focused. */}
        <div className="mt-4">
          <ChoicePills
            legend="Or pick a body part"
            name="playground-region"
            options={REGION_OPTIONS}
            value={tapped}
            onChange={setTapped}
          />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Toggle pressed={species === "dog"} onClick={() => setSpecies("dog")}>
            Dog
          </Toggle>
          <Toggle pressed={species === "cat"} onClick={() => setSpecies("cat")}>
            Cat
          </Toggle>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.values(AVATAR_MOODS).map((value) => (
            <Toggle
              key={value}
              pressed={mood === value}
              onClick={() => setMood(value)}
            >
              {AVATAR_MOOD_NAMES[value]}
            </Toggle>
          ))}
        </div>
        <label className="flex flex-col gap-1 font-extrabold">
          Health: {health}
          <input
            type="range"
            min={0}
            max={100}
            value={health}
            onChange={(event) => setHealth(Number(event.target.value))}
            className="accent-ube"
          />
        </label>
        <label className="flex flex-col gap-1 font-extrabold">
          Energy: {energy}
          <input
            type="range"
            min={0}
            max={100}
            value={energy}
            onChange={(event) => setEnergy(Number(event.target.value))}
            className="accent-ube"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Toggle pressed={bandaged} onClick={() => setBandaged(!bandaged)}>
            Bandage
          </Toggle>
          <Toggle pressed={examined} onClick={() => setExamined(!examined)}>
            Examined
          </Toggle>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => avatar.current?.celebrate()}>
            Celebrate
          </Button>
          <Button size="sm" onClick={() => avatar.current?.eat()}>
            Eat
          </Button>
          <Button size="sm" onClick={() => avatar.current?.wave()}>
            Wave
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * A live preview of the design system for review: tokens, buttons, cards,
 * the three moods and the avatar. Not linked from the app's navigation.
 */
export function DesignPreview({
  dog,
  cat,
}: {
  dog: PetAvatarTraits;
  cat: PetAvatarTraits;
}) {
  const { reduceMotion, soundOn } = usePreferences();

  return (
    <>
      <Section title="Settings">
        <div className="flex flex-wrap gap-2">
          <Toggle
            pressed={reduceMotion}
            onClick={() => updatePreferences({ reduceMotion: !reduceMotion })}
          >
            Reduce motion
          </Toggle>
          <Toggle
            pressed={soundOn}
            onClick={() => updatePreferences({ soundOn: !soundOn })}
          >
            Sound
          </Toggle>
        </div>
      </Section>

      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col items-start gap-4 rounded-3xl bg-snow p-6">
            <Wordmark className="text-[42px]" />
            <Wordmark className="text-lg" />
          </div>
          <div className="rounded-3xl bg-ube p-6">
            <Wordmark tone="white" className="text-[42px]" />
          </div>
          <span
            role="img"
            aria-label="pawgaling app icon"
            className="flex size-24 items-center justify-center rounded-3xl bg-ube text-white"
          >
            <PawMark className="h-14 w-[3.85rem]" />
          </span>
        </div>
      </Section>

      <Section title="Colors">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {SWATCHES.map(({ name, className }) => (
            <Swatch key={name} name={name} className={className} />
          ))}
        </ul>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          {BUTTON_VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
          <Button disabled>disabled</Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
        </div>
        <div className="mt-4">
          <Button variant="emergency">Go to a vet now</Button>
        </div>
        {/* Most screens style links as buttons, so preview those too. */}
        <p className="mt-6 mb-3 font-extrabold">As links</p>
        <div className="flex flex-wrap items-center gap-3">
          {BUTTON_VARIANTS.map((variant) => (
            <a
              key={variant}
              href="#buttons"
              className={buttonVariants({ variant })}
            >
              {variant}
            </a>
          ))}
          <a
            href="#buttons"
            className={buttonVariants({ variant: "emergency" })}
          >
            Go to a vet now
          </a>
        </div>
      </Section>

      <Section title="Cards">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Pagaling ka, Bantay!</CardTitle>
              <CardDescription>
                Your next check-in is tomorrow morning.
              </CardDescription>
            </CardHeader>
            <CardContent>
              Cards are white, with no outline, on a thin solid edge.
            </CardContent>
          </Card>
          <div
            role="note"
            className="flex gap-3 rounded-2xl border-2 border-gumamela bg-gumamela-tint p-4 text-ink"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            <p>
              Small emergency text is ink on the gumamela tint, never gumamela
              itself.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Moods">
        {/* data-preview: the emergency sample stills only itself, not the
            whole preview page (globals.css). */}
        <div data-preview className="grid gap-4 md:grid-cols-3">
          {SCREEN_MOODS.map((mood) => (
            <MoodSample key={mood} mood={mood} dog={dog} />
          ))}
        </div>
      </Section>

      <Section title="Avatar">
        <AvatarPlayground dog={dog} cat={cat} />
      </Section>
    </>
  );
}
