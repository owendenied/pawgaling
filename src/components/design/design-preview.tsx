"use client";

import {
  Bell,
  CalendarDays,
  CircleAlert,
  ClipboardCheck,
  FileText,
  Pill,
  Plus,
  Syringe,
} from "lucide-react";
import { motion } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { ExamBody3D } from "@/components/check/exam-body-3d";
import { rivePetSupports } from "@/components/avatar/rive/pet-view-model";
import {
  CHARM_OPTIONS,
  COAT_TYPE_OPTIONS,
  EAR_OPTIONS,
  MARKING_LABELS,
  MUZZLE_OPTIONS,
  PATTERN_OPTIONS,
  TAIL_OPTIONS,
} from "@/components/avatar/trait-options";
import {
  AVATAR_MOODS,
  type PetAvatarHandle,
  type PetAvatarTraits,
} from "@/components/avatar/types";
import { PawMark } from "@/components/brand/paw-mark";
import { Wordmark } from "@/components/brand/wordmark";
import { Confetti } from "@/components/design/confetti";
import { EmptyState } from "@/components/design/empty-state";
import { PawLoader } from "@/components/design/paw-loader";
import { Araw, Trophy } from "@/components/design/reward-art";
import { ScreenMood, useMoodTransition } from "@/components/design/screen-mood";
import { StreakBadge } from "@/components/design/streak-badge";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import {
  CalendarIcon,
  CheckPlaceIcon,
  HomePlaceIcon,
  JournalPlaceIcon,
  MeIcon,
  PlusIcon,
  RecordsPlaceIcon,
  SettingsPlaceIcon,
} from "@/components/icons/place-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
import { DoseMarksProvider } from "@/components/recovery/dose-marks";
import { DoseWeek } from "@/components/recovery/dose-week";
import { HealingTimeline } from "@/components/recovery/healing-timeline";
import { NextUpCard } from "@/components/recovery/next-up-card";
import type { Timeline } from "@/components/recovery/timeline-model";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PRESSABLE_CARD,
} from "@/components/ui/card";
import { ChoicePills } from "@/components/ui/choice-pills";
import { CHIP, CHIP_IDLE, CHIP_INTERACTIVE } from "@/components/ui/chip";
import { ConfirmBanner } from "@/components/ui/confirm-banner";
import {
  FIELD,
  FIELD_HINT,
  FIELD_LABEL,
  TEXTAREA,
} from "@/components/ui/field";
import { OptionCard, OptionList, Tick } from "@/components/ui/option-card";
import { Progress } from "@/components/ui/progress";
import { Row, RowGroup } from "@/components/ui/row";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import { SwitchTrack } from "@/components/ui/switch";
import { SCREEN_MOODS, type ScreenMood as Mood } from "@/lib/design/moods";
import { useLanguage } from "@/lib/copy/language-provider";
import { touches, type Language } from "@/lib/copy/touches";
import { enter, staggerDelay, type SpringName } from "@/lib/design/motion";
import { updatePreferences, usePreferences } from "@/lib/design/preferences";
import {
  BODY_REGION_LABELS,
  BODY_REGIONS,
  bodyRegionNumber,
  type BodyRegion,
} from "@/lib/types/body-regions";
import {
  AVATAR_BUILDS,
  AVATAR_CHARMS,
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
} from "@/lib/types/pet";
import type { Medication } from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

const REGION_OPTIONS = BODY_REGIONS.map((region) => ({
  value: region,
  label: BODY_REGION_LABELS[region],
}));

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

// Class names are written out in full so Tailwind can find them.
const NEUTRALS = [
  { name: "snow", className: "bg-snow" },
  { name: "cloud", className: "bg-cloud" },
  { name: "line", className: "bg-line" },
  { name: "line-edge", className: "bg-line-edge" },
  { name: "input", className: "bg-input" },
  { name: "muted", className: "bg-muted" },
  { name: "ink-soft", className: "bg-ink-soft" },
  { name: "ink", className: "bg-ink" },
] as const;

/*
 * Each job colour as its family of four. `sample` is the text that may sit
 * on the face: ink on the bright ones, white only on ube.
 */
const FAMILIES = [
  {
    name: "ube",
    job: "Brand, the main action, picked, the current place",
    face: "bg-ube text-white",
    swatches: ["bg-ube", "bg-ube-edge", "bg-ube-tint", "bg-ube-ink"],
    tintText: "bg-ube-tint text-ube-ink",
  },
  {
    name: "mango",
    job: "Reward, streaks, celebration; the monitor badge",
    face: "bg-mango text-ink",
    swatches: ["bg-mango", "bg-mango-edge", "bg-mango-tint", "bg-mango-ink"],
    tintText: "bg-mango-tint text-mango-ink",
  },
  {
    name: "papaya",
    job: "Warm accents; the see-a-vet-soon badge",
    face: "bg-papaya text-ink",
    swatches: [
      "bg-papaya",
      "bg-papaya-edge",
      "bg-papaya-tint",
      "bg-papaya-ink",
    ],
    tintText: "bg-papaya-tint text-papaya-ink",
  },
  {
    name: "calamansi",
    job: "Done, given, completed",
    face: "bg-calamansi text-ink",
    swatches: [
      "bg-calamansi",
      "bg-calamansi-edge",
      "bg-calamansi-tint",
      "bg-calamansi-ink",
    ],
    tintText: "bg-calamansi-tint text-calamansi-ink",
  },
  {
    name: "sky",
    job: "Information, reminders, records",
    face: "bg-sky text-ink",
    swatches: ["bg-sky", "bg-sky-edge", "bg-sky-tint", "bg-sky-ink"],
    tintText: "bg-sky-tint text-sky-ink",
  },
] as const;

const ROLES = ["", "-edge", "-tint", "-ink"] as const;

const SPECIALS = [
  { name: "gumamela", className: "bg-gumamela" },
  { name: "gumamela-edge", className: "bg-gumamela-edge" },
  { name: "gumamela-tint", className: "bg-gumamela-tint" },
  { name: "wall", className: "bg-wall" },
  { name: "wall-light", className: "bg-wall-light" },
] as const;

const TYPE_SCALE = [
  {
    className: "type-display text-ink",
    name: "type-display",
    spec: "Fredoka 700 · 40 → 64",
    sample: "For the days between vet visits.",
  },
  {
    className: "type-celebrate text-ink",
    name: "type-celebrate",
    spec: "Fredoka 700 · 36 → 48",
    sample: (language: Language) => touches.allBetter(language),
  },
  {
    className: "type-question text-ink",
    name: "type-question",
    spec: "Fredoka 600 · 26 → 32",
    sample: "Any urgent signs?",
  },
  {
    className: "type-title text-ink",
    name: "type-title",
    spec: "Fredoka 600 · 26 → 32",
    sample: "Bantay's room",
  },
  {
    className: "type-section text-ink",
    name: "type-section",
    spec: "Fredoka 600 · 20 → 22",
    sample: "Coming up",
  },
  {
    className: "type-option text-ink",
    name: "type-option",
    spec: "Nunito 700 · 17",
    sample: "Struggling to breathe",
  },
  {
    className: "type-body",
    name: "type-body",
    spec: "Nunito 500 · 16 → 17, ink-soft",
    sample:
      "A recovery plan checks in on how it's going, with a reminder each time.",
  },
  {
    className: "type-caption text-muted",
    name: "type-caption",
    spec: "Nunito 600 · 14",
    sample: "Next check-in: tomorrow, 8:00 AM",
  },
  {
    className: "type-eyebrow text-muted",
    name: "type-eyebrow",
    spec: "Nunito 800 · 13, uppercase",
    sample: "See a vet if",
  },
  {
    className: "type-stat text-ink",
    name: "type-stat",
    spec: "Fredoka 700 · 32 → 40, tabular",
    sample: "12",
  },
] as const;

const RADII = [
  { className: "rounded-lg", name: "lg · 8" },
  { className: "rounded-xl", name: "xl · 12" },
  { className: "rounded-2xl", name: "2xl · 16" },
  { className: "rounded-button-lg", name: "button-lg · 18" },
  { className: "rounded-card", name: "card · 20" },
  { className: "rounded-stage", name: "stage · 28" },
  { className: "rounded-full", name: "full" },
] as const;

/* ------------------------------------------------------------------ */
/* Components                                                          */
/* ------------------------------------------------------------------ */

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "success",
  "ghost",
  "destructive",
  "link",
] as const;

const TEXT_SIZES = ["xs", "sm", "default", "lg"] as const;
const ICON_SIZES = ["icon-xs", "icon-sm", "icon", "icon-lg"] as const;

const MOOD_NAMES: Record<Mood, string> = {
  petWorld: "Pet's world",
  flow: "Flow",
  results: "Results",
  emergency: "Emergency",
};

const MOOD_NOTES: Record<Mood, string> = {
  petWorld: "Springs as designed; the pet idles.",
  flow: "Springs as designed; nothing idles.",
  results: "Every spring becomes gentle.",
  emergency: "Nothing moves; the avatar steps aside.",
};

const AVATAR_MOOD_NAMES: Record<number, string> = {
  [AVATAR_MOODS.happy]: "Happy",
  [AVATAR_MOODS.neutral]: "Neutral",
  [AVATAR_MOODS.worried]: "Worried",
  [AVATAR_MOODS.unwell]: "Unwell",
};

const PLACE_ICONS = [
  ["Home", HomePlaceIcon],
  ["Check", CheckPlaceIcon],
  ["Journal", JournalPlaceIcon],
  ["Records", RecordsPlaceIcon],
  ["Settings", SettingsPlaceIcon],
] as const;

// The samples save nothing: "All better" only opens its dialog.
const SAMPLE_PLAN = {
  planId: "sample-plan",
  petId: "sample-pet",
  petName: "Bantay",
  saving: false,
};

const SECTIONS = [
  "Settings",
  "Logo",
  "Icons",
  "Colors",
  "Type",
  "Shape",
  "Buttons",
  "Controls",
  "Surfaces",
  "Pets",
  "Recovery",
  "Rewards",
  "States",
  "Moods",
  "Motion",
  "Avatar",
] as const;

/* ------------------------------------------------------------------ */
/* Layout helpers                                                      */
/* ------------------------------------------------------------------ */

function Section({
  title,
  children,
}: {
  title: (typeof SECTIONS)[number];
  children: ReactNode;
}) {
  return (
    <section
      id={title.toLowerCase()}
      className="scroll-mt-6 border-t-2 border-line pt-8 first:border-t-0 first:pt-0"
    >
      <h2 className="mb-5 type-title text-ink">{title}</h2>
      <div className="flex flex-col gap-8">{children}</div>
    </section>
  );
}

function Sub({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <h3 className="type-section text-ink">{title}</h3>
      {note && <p className="mt-1 type-caption text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </div>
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
        "aria-pressed:border-ube aria-pressed:bg-ube-tint aria-pressed:text-ube-ink aria-pressed:[--edge:var(--color-ube)]",
      )}
    >
      {children}
    </button>
  );
}

/** A small secondary button that replays one demo. */
function Replay({ what, onClick }: { what: string; onClick: () => void }) {
  return (
    <Button
      size="sm"
      variant="secondary"
      aria-label={`Replay ${what}`}
      onClick={onClick}
    >
      Replay
    </Button>
  );
}

/** One demo in the motion catalogue: a stage, a name and a replay. */
function MotionDemo({
  name,
  use,
  onReplay,
  children,
}: {
  name: string;
  use: string;
  onReplay: () => void;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-[17px] font-semibold text-ink">
            {name}
          </p>
          <p className="type-caption text-muted">{use}</p>
        </div>
        <Replay what={name} onClick={onReplay} />
      </div>
      <div className="flex min-h-24 items-center justify-center overflow-hidden rounded-2xl bg-cloud p-3">
        {children}
      </div>
    </li>
  );
}

const noSubscribe = () => () => {};

// Reads the value from the stylesheet, so the preview can't disagree
// with globals.css.
function useTokenValue(name: string): string {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      const value = getComputedStyle(document.documentElement)
        .getPropertyValue(`--color-${name}`)
        .trim();
      return value.startsWith("color-mix") ? "mixed" : value;
    },
    () => "",
  );
}

function Swatch({ name, className }: { name: string; className: string }) {
  const hex = useTokenValue(name);
  return (
    <li className="flex min-w-0 flex-col gap-1">
      <span
        className={cn("h-14 rounded-2xl border-2 border-line", className)}
      />
      <span className="truncate text-sm font-extrabold text-ink">{name}</span>
      <span className="text-sm font-semibold text-muted uppercase">{hex}</span>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive samples                                                 */
/* ------------------------------------------------------------------ */

function OptionSamples() {
  const [signs, setSigns] = useState<string[]>(["vomiting"]);
  const [species, setSpecies] = useState("dog");
  const toggle = (value: string) => (checked: boolean) =>
    setSigns((current) =>
      checked ? [...current, value] : current.filter((item) => item !== value),
    );
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <OptionList legend="Checkbox: pick any">
        <OptionCard
          name="preview-signs"
          value="vomiting"
          checked={signs.includes("vomiting")}
          onChange={toggle("vomiting")}
          label="Vomiting more than twice"
        />
        <OptionCard
          name="preview-signs"
          value="limping"
          checked={signs.includes("limping")}
          onChange={toggle("limping")}
          label="Limping"
          description="Holding a leg up, or walking on three"
        />
        <OptionCard
          name="preview-signs"
          value="disabled"
          checked={false}
          onChange={() => {}}
          label="Disabled option"
          disabled
        />
      </OptionList>
      <OptionList legend="Radio: pick one">
        <OptionCard
          type="radio"
          name="preview-species"
          value="dog"
          checked={species === "dog"}
          onChange={() => setSpecies("dog")}
          label="Dog"
        />
        <OptionCard
          type="radio"
          name="preview-species"
          value="cat"
          checked={species === "cat"}
          onChange={() => setSpecies("cat")}
          label="Cat"
        />
      </OptionList>
    </div>
  );
}

function SwitchSample({
  label,
  defaultOn,
  disabled = false,
}: {
  label: string;
  defaultOn: boolean;
  disabled?: boolean;
}) {
  const [on, setOn] = useState(defaultOn);
  return (
    <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 px-4 py-3 has-disabled:cursor-not-allowed">
      <span className="text-[17px] font-bold text-ink">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        disabled={disabled}
        onChange={(event) => setOn(event.target.checked)}
        className="peer sr-only"
      />
      <SwitchTrack />
    </label>
  );
}

function ChipSamples() {
  const [filter, setFilter] = useState("all");
  const [region, setRegion] = useState<string | null>("Back");
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {["all", "checks", "recovery", "records"].map((value) => (
          <Toggle
            key={value}
            pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value[0].toUpperCase() + value.slice(1)}
          </Toggle>
        ))}
      </div>
      <ChoicePills
        legend="Choice pills, on native radios"
        name="preview-pills"
        options={[
          { value: "Head", label: "Head" },
          { value: "Back", label: "Back" },
          { value: "Tail", label: "Tail" },
        ]}
        value={region}
        onChange={setRegion}
      />
    </div>
  );
}

function ProgressSample() {
  const [step, setStep] = useState(1);
  return (
    <div className="flex flex-col gap-4">
      <Progress
        value={step}
        max={5}
        label="Sample flow"
        valueText={`Step ${step + 1} of 5`}
      />
      <Progress value={1} max={2} label="Medicine" size="sm" tone="calamansi" />
      <Progress value={2} max={3} label="Streak goal" size="sm" tone="mango" />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setStep((value) => Math.max(value - 1, 0))}
        >
          Back a step
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setStep((value) => Math.min(value + 1, 5))}
        >
          Next step
        </Button>
      </div>
    </div>
  );
}

function RewardSamples() {
  const language = useLanguage();
  const [days, setDays] = useState(3);
  const [stats, setStats] = useState(0);
  const [confetti, setConfetti] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);

  // The banner leaves by itself, as it does after a save.
  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 2400);
    return () => window.clearTimeout(timer);
  }, [banner]);

  return (
    <>
      <Sub
        title="Streak badge"
        note="The araw pulses once when the number grows. Never shown at zero."
      >
        <div className="flex flex-wrap items-center gap-3">
          <StreakBadge days={days} label="days in a row" />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setDays(days + 1)}
          >
            Add a day
          </Button>
        </div>
      </Sub>
      <Sub
        title="Araw and trophy"
        note="Decorative; text beside them carries the meaning."
      >
        <div className="flex items-end gap-6">
          <Araw className="size-12" />
          <Trophy className="size-16" />
        </div>
      </Sub>
      <Sub
        title="Stat tiles"
        note="Count up 150ms apart in the pet's world; final value at once elsewhere."
      >
        <div key={stats} className="grid max-w-lg grid-cols-3 gap-3">
          <StatTile
            label="Days"
            value={9}
            tone="mango"
            icon={<CalendarDays />}
          />
          <StatTile
            label="Check-ins"
            value={4}
            tone="calamansi"
            icon={<ClipboardCheck />}
            delay={0.15}
          />
          <StatTile
            label="Doses"
            value={18}
            tone="sky"
            icon={<Pill />}
            delay={0.3}
          />
        </div>
        <div className="mt-3">
          <Replay what="stat tiles" onClick={() => setStats(stats + 1)} />
        </div>
      </Sub>
      <Sub
        title="Confetti and the footer confirmation"
        note="Confetti plays only in the pet's world, never with reduced motion."
      >
        <div className="flex flex-wrap gap-3">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setConfetti(confetti + 1)}
          >
            Play confetti
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setBanner(banner ? null : "Saved!")}
          >
            Show the banner
          </Button>
        </div>
        <Confetti fire={confetti} />
        <ConfirmBanner
          message={banner}
          detail={`${touches.confirm(language)} It's in Bantay's records.`}
        />
      </Sub>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Motion catalogue                                                    */
/* ------------------------------------------------------------------ */

const ENTRANCES = [
  { name: "fadeUp", spring: "gentle", use: "Cards and rows arriving" },
  { name: "pop", spring: "bouncy", use: "Badges, ticks, tiles" },
  { name: "stepIn", spring: "gentle", use: "A flow's next question" },
  { name: "banner", spring: "snappy", use: "The footer confirmation" },
] as const satisfies readonly {
  name: keyof typeof enter;
  spring: SpringName;
  use: string;
}[];

function EntranceDemo({ name, spring, use }: (typeof ENTRANCES)[number]) {
  const [plays, setPlays] = useState(0);
  const transition = useMoodTransition(spring);
  const shape =
    name === "banner"
      ? "absolute inset-x-0 bottom-0 flex h-12 items-center gap-2 border-t-2 border-calamansi bg-calamansi-tint px-4 font-heading text-lg font-bold text-calamansi-ink"
      : name === "pop"
        ? "flex size-12 items-center justify-center rounded-full bg-calamansi text-ink"
        : "h-12 w-40 rounded-2xl border-2 border-line bg-snow";
  return (
    <MotionDemo
      name={name}
      use={`${use} · ${spring}`}
      onReplay={() => setPlays(plays + 1)}
    >
      <div className="relative flex h-20 w-full items-center justify-center overflow-hidden">
        <motion.div
          key={plays}
          variants={enter[name]}
          initial="hidden"
          animate="shown"
          transition={transition}
          className={shape}
        >
          {name === "banner" && (
            <>
              <Tick className="size-5" /> Saved!
            </>
          )}
          {name === "pop" && <Tick className="size-6" />}
        </motion.div>
      </div>
    </MotionDemo>
  );
}

const SPRING_USES: Record<SpringName, string> = {
  snappy: "0.2s, bounce 0.15 · picked, chips, switch",
  bouncy: "0.4s, bounce 0.4 · things that pop in",
  gentle: "0.35s, no bounce · steps; all of results",
  celebrate: "0.6s, bounce 0.55 · the reveal, the trophy",
};

function SpringDemo({ spring }: { spring: SpringName }) {
  const [moved, setMoved] = useState(false);
  const transition = useMoodTransition(spring);
  return (
    <MotionDemo
      name={spring}
      use={SPRING_USES[spring]}
      onReplay={() => setMoved(!moved)}
    >
      <div className="w-full max-w-[220px]">
        <motion.div
          animate={{ x: moved ? 172 : 0 }}
          transition={transition}
          className="size-12 rounded-full bg-ube"
        />
      </div>
    </MotionDemo>
  );
}

function StaggerDemo() {
  const [plays, setPlays] = useState(0);
  const transition = useMoodTransition("gentle");
  return (
    <MotionDemo
      name="Stagger"
      use="40ms per item, capped at six"
      onReplay={() => setPlays(plays + 1)}
    >
      <ol key={plays} className="flex gap-1.5">
        {Array.from({ length: 8 }, (_, index) => (
          <motion.li
            key={index}
            variants={enter.fadeUp}
            initial="hidden"
            animate="shown"
            transition={{ ...transition, delay: staggerDelay(index) }}
            className="flex size-8 items-center justify-center rounded-lg border-2 border-line bg-snow text-xs font-extrabold text-muted"
          >
            {index + 1}
          </motion.li>
        ))}
      </ol>
    </MotionDemo>
  );
}

/** A one-off CSS animation, restarted by remounting it. */
function CssDemo({
  name,
  use,
  render,
}: {
  name: string;
  use: string;
  render: () => ReactNode;
}) {
  const [plays, setPlays] = useState(0);
  return (
    <MotionDemo name={name} use={use} onReplay={() => setPlays(plays + 1)}>
      <div key={plays} className="flex w-full items-center justify-center">
        {render()}
      </div>
    </MotionDemo>
  );
}

function MotionCatalogue() {
  return (
    <>
      <Sub
        title="Springs"
        note="Through useMoodTransition only: results calm them, emergencies stop them."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {(["snappy", "bouncy", "gentle", "celebrate"] as const).map(
            (spring) => (
              <SpringDemo key={spring} spring={spring} />
            ),
          )}
        </ul>
      </Sub>
      <Sub
        title="Entrances"
        note="Transform and opacity only. Nothing starts from scale(0)."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {ENTRANCES.map((entrance) => (
            <EntranceDemo key={entrance.name} {...entrance} />
          ))}
          <StaggerDemo />
        </ul>
      </Sub>
      <Sub
        title="CSS moments"
        note="Each has a reduce-motion fallback: loops stop, pops become fades."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          <CssDemo
            name="Press"
            use="90ms; the face sinks the whole depth"
            render={() => <Button>Press me</Button>}
          />
          <CssDemo
            name="Timeline fill"
            use="500ms, once: the track fills from the start to today"
            render={() => (
              <span className="block h-2 w-40 overflow-hidden rounded-full bg-line">
                <span
                  className="block size-full animate-track-fill rounded-full bg-calamansi reduce-motion:animate-none"
                  style={{ translate: "-35% 0" }}
                />
              </span>
            )}
          />
          <CssDemo
            name="Next stop pulse"
            use="Once, after the track has filled; never a loop"
            render={() => (
              <span className="flex size-7 animate-pulse-once items-center justify-center rounded-full bg-ube shadow-[0_0_0_4px_var(--color-ube-tint)] reduce-motion:animate-none">
                <span className="size-2.5 rounded-full bg-white" />
              </span>
            )}
          />
          <CssDemo
            name="Araw pulse"
            use="Once, when a streak grows"
            render={() => (
              <Araw className="size-12 animate-pulse-once reduce-motion:animate-none" />
            )}
          />
          <CssDemo
            name="Tick pop"
            use="The picked box's tick; a fade with reduced motion"
            render={() => (
              <span className="flex size-10 items-center justify-center rounded-lg bg-ube text-white">
                <Tick className="size-6 animate-pop-in reduce-motion:animate-fade-in" />
              </span>
            )}
          />
          <CssDemo
            name="Paw loader and shimmer"
            use="Loops while waiting; both stop with reduced motion"
            render={() => (
              <div className="flex w-full flex-col items-center gap-3">
                <PawLoader label="Loading" />
                <Skeleton className="h-6 w-40" />
              </div>
            )}
          />
        </ul>
      </Sub>
      <Sub title="The catalogue">
        <div className="overflow-x-auto rounded-card border-2 border-line">
          <table className="w-full min-w-[520px] text-left text-[15px]">
            <thead className="bg-cloud">
              <tr>
                <th className="px-4 py-2.5 type-eyebrow text-muted">Moment</th>
                <th className="px-4 py-2.5 type-eyebrow text-muted">
                  What moves
                </th>
                <th className="px-4 py-2.5 type-eyebrow text-muted">Moods</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-line font-semibold text-ink-soft">
              {CATALOGUE.map(([moment, moves, moods]) => (
                <tr key={moment}>
                  <td className="px-4 py-2.5 font-bold text-ink">{moment}</td>
                  <td className="px-4 py-2.5">{moves}</td>
                  <td className="px-4 py-2.5">{moods}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sub>
    </>
  );
}

const CATALOGUE = [
  ["Press", "The face sinks into its edge", "All but emergency"],
  ["Option picked", "Its tick pops in", "flow, petWorld"],
  ["Progress bar", "The fill slides with translateX", "flow"],
  ["Next step", "Old question out one side, new one in", "flow"],
  ["Footer confirmation", "Rises with a tick and two words", "flow, petWorld"],
  ["Node completed", "Bounces and turns calamansi", "petWorld"],
  ["Current node", "Floats 3px on a loop", "petWorld"],
  ["Reveal, Galing!", "Confetti, celebrate(), stats count up", "petWorld"],
  ["Loading", "Beans bounce; a tip cross-fades", "flow"],
  ["Skeleton", "A light band slides across", "All but emergency"],
  ["Dialog, menu", "Scales from 97%, 200ms in, 150ms out", "All but emergency"],
  ["Switch", "The knob slides", "All but emergency"],
  ["Changing nav sections", "Nothing", "n/a"],
] as const;

/* ------------------------------------------------------------------ */
/* Moods and the avatar                                                */
/* ------------------------------------------------------------------ */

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
    <ScreenMood mood={mood} className="flex flex-col gap-4 surface p-5">
      <div>
        <h3 className="type-section text-ink">{MOOD_NAMES[mood]}</h3>
        <p className="mt-1 type-caption text-muted">{MOOD_NOTES[mood]}</p>
      </div>
      <div className="flex items-center gap-3">
        <MoodDot key={plays} />
        <Replay
          what={`the ${MOOD_NAMES[mood]} mood`}
          onClick={() => setPlays(plays + 1)}
        />
      </div>
      <PetAvatar
        // This shows the SVG pet's motion, so it stays the SVG pet.
        live
        {...dog}
        health={100}
        energy={90}
        mood={AVATAR_MOODS.happy}
        bandage={0}
        examined={false}
        aria-label={`Sample avatar in the ${MOOD_NAMES[mood]} mood`}
        className="max-w-40"
      />
    </ScreenMood>
  );
}

// Choices for the Rive dog tester, in the trait lists' own order.
const words = (key: string) =>
  key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const choices = (list: Record<string, number>) =>
  Object.entries(list)
    .sort((a, b) => a[1] - b[1])
    .map(([key, value]) => ({ value, label: words(key) }));
const COAT_COLOURS = [
  { label: "Tan", primary: "#e8944f", secondary: "#7a4a2a" },
  { label: "Black and white", primary: "#2e2a28", secondary: "#f6f2ee" },
  { label: "Cream", primary: "#f1ddb8", secondary: "#8a5a3a" },
  { label: "Brown", primary: "#8b5a3c", secondary: "#f3e3c7" },
  { label: "Grey", primary: "#9a9aa2", secondary: "#f4f1ee" },
] as const;
const OFF_ON = [
  { value: 0, label: "Off" },
  { value: 1, label: "On" },
];
const MARKS = ["eyebrows", "blaze", "muzzleMask", "socks"] as const;

/**
 * The Rive pet (dog or cat) with every trait and state the app can give
 * it: pick any combination and see it drawn as the page's main pet. A
 * line under the pet says whether the Rive scene draws it or the drawn
 * pet stands in.
 */
function RivePetSample({
  dog,
  cat,
}: {
  dog: PetAvatarTraits;
  cat: PetAvatarTraits;
}) {
  const [species, setSpecies] = useState<number>(0);
  const [mood, setMood] = useState<number>(AVATAR_MOODS.happy);
  const [energy, setEnergy] = useState(90);
  const [examined, setExamined] = useState(0);
  const [ears, setEars] = useState<number>(AVATAR_EARS.dog.floppy);
  const [tail, setTail] = useState<number>(AVATAR_TAILS.dog.straight);
  const [muzzle, setMuzzle] = useState<number>(AVATAR_MUZZLES.standard);
  const [coatType, setCoatType] = useState<number>(AVATAR_COAT_TYPES.smooth);
  const [figure, setFigure] = useState<number>(AVATAR_FIGURES.side);
  const [build, setBuild] = useState<number>(AVATAR_BUILDS.medium);
  const [pattern, setPattern] = useState<number>(AVATAR_PATTERNS.solid);
  const [colour, setColour] = useState(0);
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [neckwear, setNeckwear] = useState(0);
  const [charm, setCharm] = useState(0);
  const [bandage, setBandage] = useState(0);
  const [healing, setHealing] = useState(0);
  const avatar = useRef<PetAvatarHandle>(null);

  const activeSpecies = species === 1 ? "cat" : "dog";
  const base = activeSpecies === "cat" ? cat : dog;

  const traits: PetAvatarTraits = {
    ...base,
    species: activeSpecies,
    ears,
    tail,
    muzzle,
    coatType,
    figure,
    build,
    pattern,
    coatPrimary: COAT_COLOURS[colour].primary,
    coatSecondary: COAT_COLOURS[colour].secondary,
    coatTertiary: null,
    markings: MARKS.filter((mark) => marks[mark]),
    customSkin: {
      bandana: neckwear === 1 || neckwear === 3,
      recoveryCone: neckwear === 2 || neckwear === 3,
      charm: AVATAR_CHARMS[charm] ?? "tag",
    },
  };
  const rive = rivePetSupports(traits, bandage);

  return (
    <Sub
      title="Rive pet"
      note="Dog and cat scenes with every trait and state, drawn as the page's main pet. Combinations a scene doesn't draw keep the drawn pet."
    >
      <div className="grid gap-6 md:grid-cols-[1fr_22rem]">
        <div className="sticky top-14 z-10 -mx-4 bg-snow px-4 pt-8 pb-3 md:top-8 md:mx-0 md:self-start md:px-0 md:pt-0">
          <PetAvatar
            ref={avatar}
            {...traits}
            health={100}
            energy={energy}
            mood={mood}
            bandage={bandage}
            healing={healing}
            examined={examined === 1}
            stage
            aria-label={`Rive ${activeSpecies} sample`}
            className="mx-auto max-w-56 md:max-w-sm"
          />
          <p className="mt-3 text-center type-caption text-muted">
            {rive
              ? "Drawn with Rive."
              : "Drawn pet: this combination isn't in the Rive scene."}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => avatar.current?.celebrate()}
            >
              Celebrate
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => avatar.current?.eat()}
            >
              Eat
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => avatar.current?.wave()}
            >
              Wave
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <ChoicePills
            legend="Species"
            name="rive-species"
            options={[
              { value: 0, label: "Dog" },
              { value: 1, label: "Cat" },
            ]}
            value={species}
            onChange={(next) => {
              setSpecies(next);
              if (next === 0 && charm >= 4) setCharm(0);
            }}
          />
          <ChoicePills
            legend="Mood"
            name="rive-mood"
            options={choices(AVATAR_MOODS)}
            value={mood}
            onChange={setMood}
          />
          <ChoicePills
            legend="Energy"
            name="rive-energy"
            options={[
              { value: 90, label: "Rested" },
              { value: 20, label: "Sleepy" },
            ]}
            value={energy}
            onChange={setEnergy}
          />
          <ChoicePills
            legend="Being examined"
            name="rive-examined"
            options={OFF_ON}
            value={examined}
            onChange={setExamined}
          />
          <ChoicePills
            legend="Ears"
            name="rive-ears"
            options={EAR_OPTIONS[activeSpecies]}
            value={ears}
            onChange={setEars}
          />
          <ChoicePills
            legend="Tail"
            name="rive-tail"
            options={TAIL_OPTIONS[activeSpecies]}
            value={tail}
            onChange={setTail}
          />
          <ChoicePills
            legend="Muzzle"
            name="rive-muzzle"
            options={MUZZLE_OPTIONS[activeSpecies]}
            value={muzzle}
            onChange={setMuzzle}
          />
          <ChoicePills
            legend="Coat"
            name="rive-coat"
            options={COAT_TYPE_OPTIONS[activeSpecies]}
            value={coatType}
            onChange={setCoatType}
          />
          <ChoicePills
            legend="Figure"
            name="rive-figure"
            options={choices(AVATAR_FIGURES)}
            value={figure}
            onChange={setFigure}
          />
          <ChoicePills
            legend="Size"
            name="rive-build"
            options={choices(AVATAR_BUILDS)}
            value={build}
            onChange={setBuild}
          />
          <ChoicePills
            legend="Colours"
            name="rive-colour"
            options={COAT_COLOURS.map(({ label }, value) => ({ value, label }))}
            value={colour}
            onChange={setColour}
          />
          <ChoicePills
            legend="Pattern"
            name="rive-pattern"
            options={PATTERN_OPTIONS[activeSpecies]}
            value={pattern}
            onChange={setPattern}
          />
          {MARKS.map((mark) => (
            <ChoicePills
              key={mark}
              legend={MARKING_LABELS[activeSpecies][mark]}
              name={`rive-${mark}`}
              options={OFF_ON}
              value={marks[mark] ?? 0}
              onChange={(on) =>
                setMarks((current) => ({ ...current, [mark]: on }))
              }
            />
          ))}
          <ChoicePills
            legend="Neckwear"
            name="rive-neckwear"
            options={["Collar", "Bandana", "Cone", "Bandana and cone"].map(
              (label, value) => ({ value, label }),
            )}
            value={neckwear}
            onChange={setNeckwear}
          />
          <ChoicePills
            legend="Charm"
            name="rive-charm"
            options={CHARM_OPTIONS[activeSpecies].map(({ value, label }) => ({
              value: AVATAR_CHARMS.indexOf(value),
              label,
            }))}
            value={charm}
            onChange={setCharm}
          />
          <ChoicePills
            legend="Bandage"
            name="rive-bandage"
            options={[
              { value: 0, label: "None" },
              ...BODY_REGIONS.map((region) => ({
                value: bodyRegionNumber(region),
                label: BODY_REGION_LABELS[region],
              })),
            ]}
            value={bandage}
            onChange={setBandage}
          />
          <ChoicePills
            legend="Healing"
            name="rive-healing"
            options={[
              { value: 0, label: "Just started" },
              { value: 0.5, label: "Halfway" },
              { value: 1, label: "Nearly done" },
            ]}
            value={healing}
            onChange={setHealing}
          />
        </div>
      </div>
    </Sub>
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
        <p aria-live="polite" className="mt-2 text-center font-bold text-muted">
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
          <Button
            size="sm"
            variant="secondary"
            onClick={() => avatar.current?.celebrate()}
          >
            Celebrate
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => avatar.current?.eat()}
          >
            Eat
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => avatar.current?.wave()}
          >
            Wave
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

/**
 * The living spec: every token, every component in every state, the four
 * moods and the motion catalogue with a replay for each animation. Built
 * from the real components, so it can't drift from the app. Not linked
 * from the app's navigation.
 *
 * @param view - The segmented control's sample view, from the URL.
 */
export function DesignPreview({
  dog,
  cat,
  view,
  timelines,
  doses,
}: {
  dog: PetAvatarTraits;
  cat: PetAvatarTraits;
  view: string;
  /** Sample plans for the healing timeline, built on the server. */
  timelines: readonly { name: string; note: string; timeline: Timeline }[];
  /** Sample medicines and marks for the week grid. */
  doses: {
    medications: readonly Medication[];
    logs: readonly { medicationId: string; scheduledFor: string }[];
    nowIso: string;
  };
}) {
  const { reduceMotion, soundOn } = usePreferences();
  const language = useLanguage();

  return (
    <div className="flex flex-col gap-12">
      <nav aria-label="Sections" className="flex flex-wrap gap-2">
        {SECTIONS.map((section) => (
          <a
            key={section}
            href={`#${section.toLowerCase()}`}
            className={cn(CHIP, CHIP_IDLE, CHIP_INTERACTIVE, "h-9 px-3.5")}
          >
            {section}
          </a>
        ))}
      </nav>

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
          <div className="flex flex-col items-start gap-4 surface p-6">
            <Wordmark className="text-[42px]" />
            <Wordmark className="text-lg" />
          </div>
          <div className="rounded-card bg-ube p-6">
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

      <Section title="Icons">
        <Sub
          title="Places"
          note="One family, one colour at a time. A line for places you aren't in; filled, in a tinted tile, for the one you are."
        >
          <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
            <div className="flex items-center gap-5 text-muted">
              {PLACE_ICONS.map(([name, Icon]) => (
                <Icon key={name} className="size-7" />
              ))}
            </div>
            <div className="flex items-center gap-2 text-ube-ink">
              {PLACE_ICONS.map(([name, Icon]) => (
                <span
                  key={name}
                  className="flex h-9 w-12 items-center justify-center rounded-xl border-2 border-ube bg-ube-tint"
                >
                  <Icon filled className="size-[26px]" />
                </span>
              ))}
            </div>
            <span className="flex size-[58px] items-center justify-center rounded-full bg-ube text-white">
              <CheckPlaceIcon className="size-7" strokeWidth={2.4} />
            </span>
          </div>
          <p className="mt-3 type-caption text-muted">
            Home, Check, Journal, Records, Settings; then the raised Check on
            phones.
          </p>
        </Sub>
        <Sub
          title="Utility"
          note="24px, a 2px stroke, round caps and joins, in the current text colour."
        >
          <div className="flex items-center gap-5 text-ink">
            <CalendarIcon />
            <PlusIcon />
            <MeIcon />
            <Bell aria-hidden />
            <Pill aria-hidden />
            <Syringe aria-hidden />
          </div>
        </Sub>
      </Section>

      <Section title="Colors">
        <Sub title="Neutrals" note="Cool whites with a trace of ube.">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {NEUTRALS.map(({ name, className }) => (
              <Swatch key={name} name={name} className={className} />
            ))}
          </ul>
        </Sub>
        <Sub
          title="Colours with a job"
          note="Face, edge, tint, ink. Ink text on the bright faces; white only on ube."
        >
          <ul className="flex flex-col gap-6">
            {FAMILIES.map((family) => (
              <li key={family.name}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="font-heading text-lg font-semibold text-ink">
                    {family.name}
                  </p>
                  <p className="type-caption text-muted">{family.job}</p>
                </div>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                  {ROLES.map((role, index) => (
                    <Swatch
                      key={role}
                      name={`${family.name}${role}`}
                      className={family.swatches[index]}
                    />
                  ))}
                  <li
                    className={cn(
                      "flex h-14 items-center justify-center rounded-2xl font-heading text-lg font-semibold",
                      family.face,
                    )}
                  >
                    Aa face
                  </li>
                  <li
                    className={cn(
                      "flex h-14 items-center justify-center rounded-2xl font-heading text-lg font-semibold",
                      family.tintText,
                    )}
                  >
                    Aa tint
                  </li>
                </ul>
              </li>
            ))}
          </ul>
        </Sub>
        <Sub
          title="Emergency and scenes"
          note="Gumamela is for emergencies only, never behind small text. The wall lives in scenes and the scrapbook."
        >
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {SPECIALS.map(({ name, className }) => (
              <Swatch key={name} name={name} className={className} />
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <UrgencyBadge urgency="go_now" />
            <UrgencyBadge urgency="see_vet_soon" />
            <UrgencyBadge urgency="monitor" />
          </div>
          <div
            role="note"
            className="mt-4 flex gap-3 rounded-2xl border-2 border-gumamela bg-gumamela-tint p-4 text-ink"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            <p className="font-semibold">
              Small emergency text is ink on the gumamela tint, never gumamela
              itself.
            </p>
          </div>
        </Sub>
      </Section>

      <Section title="Type">
        <ul className="divide-y-2 divide-line rounded-card border-2 border-line">
          {TYPE_SCALE.map((row) => (
            <li
              key={row.name}
              className="flex flex-col gap-1 px-4 py-4 md:flex-row md:items-baseline md:gap-6"
            >
              <span className="w-44 shrink-0">
                <code className="block text-sm font-extrabold text-ube-ink">
                  {row.name}
                </code>
                <span className="block text-[13px] font-semibold text-muted">
                  {row.spec}
                </span>
              </span>
              <p className={cn("min-w-0", row.className)}>
                {typeof row.sample === "function"
                  ? row.sample(language)
                  : row.sample}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Shape">
        <Sub title="Radii">
          <ul className="flex flex-wrap gap-4">
            {RADII.map((radius) => (
              <li
                key={radius.name}
                className="flex flex-col items-center gap-2"
              >
                <span
                  className={cn(
                    "size-20 border-2 border-line bg-cloud",
                    radius.className,
                  )}
                />
                <span className="text-sm font-bold text-muted">
                  {radius.name}
                </span>
              </li>
            ))}
          </ul>
        </Sub>
        <Sub
          title="Depth"
          note="A solid edge means pressable. Hover lifts 1px on mouse pointers only."
        >
          <div className="flex flex-wrap items-start gap-4 pb-2">
            <button
              type="button"
              className="flex h-12 edge items-center rounded-2xl border-2 border-line bg-snow px-4 font-bold text-ink outline-hidden [--edge:var(--color-line-edge)] depth-1 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              depth-1 · 2px
            </button>
            <button
              type="button"
              className="flex h-12 edge items-center rounded-2xl border-2 border-line bg-snow px-4 font-bold text-ink outline-hidden [--edge:var(--color-line-edge)] depth-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              depth-2 · 4px
            </button>
            <button
              type="button"
              className="flex h-12 edge items-center rounded-2xl border-2 border-transparent bg-ube px-4 font-bold text-white outline-hidden [--edge:var(--color-ube-edge)] depth-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              depth-3 · 6px
            </button>
          </div>
        </Sub>
      </Section>

      <Section title="Buttons">
        <Sub
          title="Variants"
          note="One default per screen. Success never sits beside a default of the same size."
        >
          <div className="flex flex-wrap items-center gap-3">
            {BUTTON_VARIANTS.map((variant) => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </div>
          <div className="mt-4">
            <Button variant="emergency">Go to a vet now</Button>
          </div>
        </Sub>
        <Sub
          title="Every size, and disabled"
          note="Disabled lies flat: a line face, a muted label, no edge."
        >
          <div className="overflow-x-auto pb-2">
            <table className="text-left">
              <thead>
                <tr>
                  <th className="pr-4 pb-3 type-eyebrow text-muted">Variant</th>
                  {[...TEXT_SIZES, "icon", "disabled"].map((size) => (
                    <th
                      key={size}
                      className="pr-4 pb-3 type-eyebrow text-muted"
                    >
                      {size}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BUTTON_VARIANTS.map((variant) => (
                  <tr key={variant}>
                    <th className="pr-4 pb-4 text-sm font-extrabold text-ink">
                      {variant}
                    </th>
                    {TEXT_SIZES.map((size) => (
                      <td key={size} className="pr-4 pb-4">
                        <Button variant={variant} size={size}>
                          Save
                        </Button>
                      </td>
                    ))}
                    <td className="pr-4 pb-4">
                      <div className="flex items-center gap-2">
                        {ICON_SIZES.map((size) => (
                          <Button
                            key={size}
                            variant={variant}
                            size={size}
                            aria-label={`Add, ${variant} ${size}`}
                          >
                            <Plus />
                          </Button>
                        ))}
                      </div>
                    </td>
                    <td className="pr-4 pb-4">
                      <Button variant={variant} disabled>
                        Save
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Sub>
        <Sub
          title="Saving"
          note="The button keeps its width and shows the paw loader; it can't be pressed twice."
        >
          {/* aria-busy, not disabled: a disabled button would lie flat
              and read as "not yet" rather than "working on it". */}
          <Button aria-busy className="min-w-40">
            <PawLoader label="Saving" tone="white" />
          </Button>
        </Sub>
        {/* Most screens style links as buttons, so preview those too. */}
        <Sub
          title="As links"
          note="buttonVariants on a Link, never a button inside a link."
        >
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
        </Sub>
      </Section>

      <Section title="Controls">
        <Sub
          title="Chips"
          note="Round, on a 2px edge. Picked like an option card."
        >
          <ChipSamples />
        </Sub>
        <Sub
          title="Option cards"
          note="Native checkbox or radio underneath. Picked: ube border, tint, ube-ink and a ticked box."
        >
          <OptionSamples />
        </Sub>
        <Sub
          title="Fields"
          note="Input outlines are 3.5:1. Errors keep an ink border and an icon; never red."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <label htmlFor="preview-name" className={FIELD_LABEL}>
                Name
              </label>
              <input
                id="preview-name"
                className={FIELD}
                placeholder="Bantay"
                aria-describedby="preview-name-hint"
              />
              <span id="preview-name-hint" className={FIELD_HINT}>
                As you call them at home.
              </span>
            </div>
            <div>
              <label htmlFor="preview-weight" className={FIELD_LABEL}>
                Weight in kg
              </label>
              <input
                id="preview-weight"
                className={FIELD}
                defaultValue="heavy"
                aria-invalid
                aria-describedby="preview-weight-error"
              />
              <span
                id="preview-weight-error"
                className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-ink"
              >
                <CircleAlert aria-hidden className="size-4 shrink-0" />
                Enter a number, like 12.5
              </span>
            </div>
            <div>
              <label htmlFor="preview-notes" className={FIELD_LABEL}>
                What&apos;s going on?
              </label>
              <textarea
                id="preview-notes"
                className={TEXTAREA}
                placeholder="Describe it in English, Filipino or Taglish"
              />
            </div>
            <div>
              <label htmlFor="preview-disabled" className={FIELD_LABEL}>
                Disabled
              </label>
              <input
                id="preview-disabled"
                className={FIELD}
                defaultValue="Can't be changed"
                disabled
              />
            </div>
          </div>
        </Sub>
        <Sub
          title="Switches"
          note="The knob slides on a quick spring and carries a tick when on."
        >
          <RowGroup className="max-w-md">
            <SwitchSample label="Reminder emails" defaultOn />
            <SwitchSample label="Sound" defaultOn={false} />
            <SwitchSample label="Disabled" defaultOn={false} disabled />
          </RowGroup>
        </Sub>
        <Sub
          title="Segmented control"
          note="Links with a search parameter, so it works without JavaScript."
        >
          <Segmented
            label="Sample views"
            value={view}
            className="max-w-md"
            options={[
              {
                value: "upcoming",
                label: "Coming up",
                href: "/design?view=upcoming",
              },
              {
                value: "calendar",
                label: "Calendar",
                href: "/design?view=calendar",
              },
              {
                value: "history",
                label: "History",
                href: "/design?view=history",
              },
            ]}
          />
        </Sub>
        <Sub
          title="Progress"
          note="Slides with translateX; jumps with reduced motion."
        >
          <ProgressSample />
        </Sub>
      </Section>

      <Section title="Surfaces">
        <Sub
          title="Cards"
          note="Static cards are flat with a 2px border. Pressable cards add the edge."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{touches.getWell(language, "Bantay")}</CardTitle>
                <CardDescription>
                  Next check-in: tomorrow morning.
                </CardDescription>
              </CardHeader>
              <CardContent className="type-body">
                A static card: snow, 2px line border, 20px radius, no edge.
              </CardContent>
            </Card>
            <a
              href="#surfaces"
              className={cn("flex flex-col gap-1 surface p-5", PRESSABLE_CARD)}
            >
              <span className="type-section text-ink">Take a photo</span>
              <span className="type-body">
                A pressable card: the same, on a 4px edge that presses.
              </span>
            </a>
          </div>
        </Sub>
        <Sub
          title="Rows"
          note="64px, a 40px icon tile in a job tint. Grouped rows share one card."
        >
          <RowGroup className="max-w-md">
            <Row
              icon={<Syringe />}
              tone="sky"
              label="Anti-rabies"
              caption="Due December 14"
            />
            <Row
              icon={<Pill />}
              tone="calamansi"
              label="Medicine, 2 of 2"
              caption="Given at 8:00 AM"
              trailing={<Tick className="size-6 text-calamansi-ink" />}
            />
            <Row
              icon={<Bell />}
              tone="mango"
              label="Reminders"
              caption="By email"
              href="#surfaces"
            />
            <Row
              icon={<FileText />}
              tone="ube"
              label="Vet summary"
              caption="Every check, record and dose"
              href="#surfaces"
            />
          </RowGroup>
        </Sub>
      </Section>

      <Section title="Pets">
        <Sub
          title="Pet photo"
          note="A round photo wherever a pet is named. Without one, or if it fails to load, a faceless silhouette of the species in the pet's coat."
        >
          <div className="flex flex-wrap items-end gap-4">
            {([28, 36, 44, 64] as const).map((size) => (
              <PetPhoto key={size} species="dog" coat="#C68642" size={size} />
            ))}
            {([28, 36, 44, 64] as const).map((size) => (
              <PetPhoto key={size} species="cat" coat="#8A8D91" size={size} />
            ))}
            <PetPhoto species="dog" coat="#FFFFFF" size={64} />
            <PetPhoto species="cat" coat="#1F1D24" size={64} />
            <PetPhoto species="cat" coat="#F3E3C7" size={64} />
            <PetPhoto species="dog" coat="#2A2320" size={64} />
          </div>
        </Sub>
      </Section>

      <Section title="Recovery">
        {timelines.map(({ name, note, timeline }) => (
          <Sub key={name} title={name} note={note}>
            <div className="flex max-w-3xl flex-col gap-6">
              <NextUpCard nextUp={timeline.nextUp} plan={SAMPLE_PLAN} />
              <HealingTimeline
                timeline={timeline}
                pet={{ species: "dog", coat: dog.coatPrimary }}
                plan={SAMPLE_PLAN}
              />
            </div>
          </Sub>
        ))}
        <Sub
          title="This week"
          note="A row per dose time. Given is a ticked calamansi dot, today's is an ube ring to tap, one nobody marked is dashed, one to come is a faint dot."
        >
          <DoseMarksProvider petId="preview">
            <DoseWeek {...doses} saving={false} className="max-w-3xl" />
          </DoseMarksProvider>
        </Sub>
      </Section>

      <Section title="Rewards">
        <RewardSamples />
      </Section>

      <Section title="States">
        <Sub
          title="Paw loader"
          note="Never a bare spinner. The label is read to screen readers."
        >
          <div className="flex flex-wrap items-center gap-6">
            <PawLoader label="Checking for urgent signs" showLabel />
            <span className="rounded-2xl bg-ube px-4 py-3">
              <PawLoader label="Saving" tone="white" />
            </span>
          </div>
        </Sub>
        <Sub
          title="Skeleton"
          note="Chunky cloud blocks in the shape of the screen to come."
        >
          <div className="flex max-w-md flex-col gap-3">
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-28 w-full rounded-card" />
            <Skeleton className="h-16 w-full" />
          </div>
        </Sub>
        <Sub title="Empty state" note="The pet, one line and one button.">
          <EmptyState
            className="max-w-md"
            art={
              <PetAvatar
                {...dog}
                health={100}
                energy={90}
                mood={AVATAR_MOODS.happy}
                bandage={0}
                examined={false}
                aria-label="Bantay, waiting for the first record"
                className="w-[120px]"
              />
            }
            title="No records yet"
            body="Add a vaccine or a vet visit and it shows up here."
            action={<Button>Add a record</Button>}
          />
        </Sub>
        <Sub title="Error" note="Calm, bordered, no pet and no motion.">
          <div className="max-w-md surface p-6">
            <p className="type-section text-ink">
              This screen didn&apos;t load
            </p>
            <p className="mt-2 type-body">
              Check your connection, then try again.
            </p>
            <Button variant="secondary" className="mt-5">
              Try again
            </Button>
          </div>
        </Sub>
      </Section>

      <Section title="Moods">
        {/* data-preview: the emergency sample stills only itself, not the
            whole preview page (globals.css). */}
        <div data-preview className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SCREEN_MOODS.map((mood) => (
            <MoodSample key={mood} mood={mood} dog={dog} />
          ))}
        </div>
      </Section>

      <Section title="Motion">
        <MotionCatalogue />
      </Section>

      <Section title="Avatar">
        <AvatarPlayground dog={dog} cat={cat} />
        <RivePetSample dog={dog} cat={cat} />
        <ExamBody3DSample dog={dog} cat={cat} />
      </Section>
    </div>
  );
}

function ExamBody3DSample({
  dog,
  cat,
}: {
  dog: PetAvatarTraits;
  cat: PetAvatarTraits;
}) {
  const [species, setSpecies] = useState<"dog" | "cat">("dog");
  const [region, setRegion] = useState<BodyRegion | null>("back_left_leg");
  const [showPast, setShowPast] = useState(true);
  const traits = species === "dog" ? dog : cat;
  const pastRegions: readonly BodyRegion[] = showPast
    ? species === "dog"
      ? ["back_left_leg", "ears"]
      : ["eyes", "mouth"]
    : [];

  return (
    <Sub
      title="3D exam body"
      note="Lazy-loaded low-poly GLB used only on the symptom check's where step. Falls back to the 2D pet on reduced motion, Simple pet, or without WebGL."
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <div className="w-full max-w-sm">
          <ExamBody3D
            species={species}
            petName={species === "dog" ? "Bantay" : "Mingming"}
            selectedRegion={region}
            pastRegions={pastRegions}
            onRegionTap={setRegion}
            fallback={
              <PetAvatar
                {...traits}
                health={85}
                energy={80}
                mood={AVATAR_MOODS.neutral}
                bandage={0}
                examined={false}
                selectedRegion={region}
                onRegionTap={setRegion}
                aria-label="3D exam body 2D fallback"
                className="mx-auto w-full"
              />
            }
          />
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["dog", "cat"] as const).map((next) => (
              <button
                key={next}
                type="button"
                aria-pressed={species === next}
                onClick={() => setSpecies(next)}
                className={cn(
                  CHIP,
                  CHIP_INTERACTIVE,
                  species === next
                    ? "text-ube-press border-ube bg-ube-tint"
                    : CHIP_IDLE,
                )}
              >
                {next === "dog" ? "Exam dog" : "Exam cat"}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={showPast}
              onClick={() => setShowPast((value) => !value)}
              className={cn(
                CHIP,
                CHIP_INTERACTIVE,
                showPast ? "text-ube-press border-ube bg-ube-tint" : CHIP_IDLE,
              )}
            >
              {showPast ? "Past glow on" : "Past glow off"}
            </button>
          </div>
          <ChoicePills
            name="design-exam-region"
            legend="Exam region"
            options={REGION_OPTIONS}
            value={region ?? "head"}
            onChange={setRegion}
          />
        </div>
      </div>
    </Sub>
  );
}
