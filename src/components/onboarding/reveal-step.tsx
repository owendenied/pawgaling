"use client";

import { CircleAlert, Columns2 } from "lucide-react";
import { motion, useReducedMotionConfig } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";

import type { TraitsReading } from "@/app/(onboarding)/onboarding/actions";
import { PetAvatar } from "@/components/avatar/pet-avatar";
import {
  TraitEditor,
  type TraitFocusRequest,
} from "@/components/avatar/trait-editor";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { Confetti } from "@/components/design/confetti";
import { PawLoader } from "@/components/design/paw-loader";
import { useMoodTransition } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { OnboardStage } from "@/components/lambing/onboard-stage";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import { Tick } from "@/components/ui/option-card";
import { Skeleton } from "@/components/ui/skeleton";
import { enter } from "@/lib/design/motion";
import { defaultAvatarTraits } from "@/lib/pets/avatar-presets";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { RevealStage } from "./reveal-stage";
import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";
import { TraitsProblem } from "./traits-problem";
import {
  describeFoundTraits,
  moodForRevealStage,
  stageIndex,
  TWIN_REVEAL_STAGES,
  TWIN_STAGE_LABELS,
  TWIN_STAGE_MS,
  traitsForRevealStage,
  type FoundTraitPill,
  type TwinRevealStage,
} from "./twin-reveal-sequence";

// Below this, the owner is asked to check each trait, so the editor opens
// by itself.
const SURE_ENOUGH = 0.6;

// The checklist ticks one line this often while the photo is read. The
// last line waits for the answer, so it never claims more than is done.
const TICK_MS = 500;
const CHECKLIST = ["Coat colours", "Ears", "Tail"] as const;
// A beat with every line ticked before the reveal, so the third tick is
// seen rather than skipped.
const BEAT_MS = 450;

const EDITOR_ID = "trait-editor";

type Mode = "found" | "unsure" | "by-hand";

/** The photo in a white polaroid frame, tilted a little. */
function Polaroid({
  photoUrl,
  name,
  caption,
  reading = false,
  className,
}: {
  photoUrl: string;
  name: string;
  /** Short Fredoka label tucked under the photo, when room allows. */
  caption?: string;
  /** Slides a calm shimmer across the photo while traits load. */
  reading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border-2 border-line bg-snow p-2 shadow-polaroid",
        caption ? "pb-2.5" : "pb-6",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-lg bg-cloud">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img
          src={photoUrl}
          alt={`Photo of ${name}`}
          className="aspect-square w-full object-cover"
        />
        {reading && (
          <Skeleton className="absolute inset-0 rounded-none bg-transparent" />
        )}
      </div>
      {caption && (
        <p className="mt-1.5 truncate text-center font-heading text-[13px] font-semibold text-muted">
          {caption}
        </p>
      )}
    </div>
  );
}

/** While the photo is read: the framed polaroid with a calm shimmer and checklist. */
function Reading({
  name,
  photoUrl,
  ticked,
  onBack,
  onSetByHand,
}: {
  name: string;
  photoUrl: string;
  ticked: number;
  onBack: () => void;
  /** Stops waiting for the photo and opens the editor. */
  onSetByHand: () => void;
}) {
  const lambing = useLambing() !== null;
  return (
    <>
      <FlowQuestion stepKey="reading" title={`Looking at ${name}'s photo…`}>
        <div className="flex flex-col items-center gap-7">
          <Polaroid
            photoUrl={photoUrl}
            name={name}
            caption={name}
            reading
            className={cn("w-56 -rotate-2 md:w-64", lambing && "lg:hidden")}
          />
          <PawLoader label={`Reading ${name}'s photo`} />
          <ul className="flex w-full max-w-60 flex-col gap-3">
            {CHECKLIST.map((line, index) => {
              const done = index < ticked;
              return (
                <li key={line} className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                      done
                        ? "border-calamansi bg-calamansi text-ink"
                        : "border-line bg-cloud",
                    )}
                  >
                    {done && (
                      <Tick className="size-[18px] animate-pop-in reduce-motion:animate-fade-in" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "type-option",
                      done ? "text-ink" : "text-muted",
                    )}
                  >
                    {line}
                    {done && <span className="sr-only">, done</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </FlowQuestion>
      <StepFooter>
        {!lambing && (
          <Button
            variant="secondary"
            size="lg"
            className={FOOTER_BUTTON}
            onClick={onBack}
          >
            Back
          </Button>
        )}
        <Button
          variant="secondary"
          size="lg"
          className={FOOTER_BUTTON}
          onClick={onSetByHand}
        >
          Set the look yourself
        </Button>
      </StepFooter>
    </>
  );
}

/**
 * The twin reveal stage: when a photo was provided, it sits in a polaroid
 * frame beside the living twin as the avatar builds itself part by part
 * (body, coat colour, ears, tail, then a wag/celebration) via Rive view-model
 * sequencing. Under reduced motion or manual creation, the twin appears whole
 * immediately with no hop, sequence timers, or confetti.
 */
function RevealedPet({
  name,
  species,
  photoUrl,
  traits,
  mode,
  stage,
  compact,
  showPhoto,
  onTogglePhoto,
}: {
  name: string;
  species: Species;
  /** Missing when the owner skipped the photo. */
  photoUrl: string | null;
  traits: AvatarTraits;
  mode: Mode;
  stage: TwinRevealStage;
  /** Smaller while the editor is open, so the avatar stays in view. */
  compact: boolean;
  /** Whether the photo frame stays visible beside the twin while editing. */
  showPhoto: boolean;
  onTogglePhoto: () => void;
}) {
  const avatar = useRef<PetAvatarHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const celebratedRef = useRef(false);
  const reduce = useReducedMotionConfig() ?? false;
  const pop = useMoodTransition("bouncy");
  const celebrate = useMoodTransition("celebrate");
  const celebrates = mode !== "by-hand" && !reduce;
  const displayTraits = traitsForRevealStage(traits, stage);
  const displayMood = moodForRevealStage(stage);
  const building = celebrates && stage !== "wag";

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!celebrates || stage !== "wag" || celebratedRef.current) return;
    celebratedRef.current = true;
    avatar.current?.celebrate();
  }, [celebrates, stage]);

  const showSideBySide = Boolean(photoUrl) && (!compact || showPhoto);

  return (
    <>
      {/* Confetti checks the device's setting only; this also respects the
          in-app reduced motion setting. */}
      {celebrates && stage === "wag" && <Confetti />}
      <div
        data-reveal-stage={stage}
        className={cn(
          // The pet's scene is wider than its box (room to turn and run).
          // Clipped sideways, it can't widen a phone's page; above, it
          // keeps the headroom a jump needs.
          "mx-auto w-full overflow-x-clip rounded-stage bg-wall/55",
          compact
            ? "max-w-[360px] p-2.5"
            : showSideBySide
              ? "max-w-[520px] p-3.5 md:p-5"
              : "max-w-[340px] p-3.5 md:max-w-[380px]",
        )}
      >
        <div
          className={cn(
            showSideBySide
              ? compact
                ? "grid grid-cols-[92px_minmax(0,1fr)] items-center gap-3"
                : "grid grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] items-center gap-3 md:gap-5"
              : "mx-auto w-full",
            !showSideBySide &&
              (compact ? "max-w-[180px]" : "max-w-[300px] md:max-w-[340px]"),
          )}
        >
          {showSideBySide && photoUrl && (
            <motion.div
              variants={{
                hidden: { ...enter.pop.hidden, rotate: compact ? 0 : -2 },
                shown: { ...enter.pop.shown, rotate: compact ? 0 : -2 },
              }}
              initial={reduce ? false : "hidden"}
              animate="shown"
              transition={pop}
            >
              <Polaroid
                photoUrl={photoUrl}
                name={name}
                caption={compact ? undefined : name}
                className={cn(compact && "p-1.5 pb-3")}
              />
            </motion.div>
          )}

          {/* The size switches in one step, not animated, so the canvas
              never redraws mid-resize. */}
          <div className="relative w-full">
            <span
              aria-hidden
              className="absolute inset-x-[8%] top-[2%] aspect-square rounded-full bg-ube-tint/80"
            />
            <motion.div
              variants={enter.pop}
              initial={reduce ? false : "hidden"}
              animate="shown"
              transition={{ ...celebrate, delay: reduce ? 0 : 0.08 }}
              className="relative"
            >
              <PetAvatar
                stage
                ref={avatar}
                species={species}
                {...displayTraits}
                health={100}
                energy={90}
                mood={displayMood}
                bandage={0}
                examined={false}
                aria-label={`${name}'s avatar`}
              />
            </motion.div>
          </div>
        </div>

        {building && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 text-center type-caption text-ube-ink"
          >
            {TWIN_STAGE_LABELS[stage]}…
          </p>
        )}

        {compact && photoUrl && (
          <div className="mt-2.5 flex justify-center">
            <button
              type="button"
              aria-pressed={showPhoto}
              onClick={onTogglePhoto}
              className={cn(
                CHIP,
                CHIP_INTERACTIVE,
                "h-8 px-3 text-[13px]",
                showPhoto ? CHIP_PICKED : CHIP_IDLE,
              )}
            >
              <Columns2 aria-hidden className="size-3.5" />
              Compare with photo
            </button>
          </div>
        )}
      </div>

      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-4 animate-fade-up text-center type-celebrate text-ink outline-hidden [animation-delay:180ms] reduce-motion:animate-fade-in"
      >
        {mode === "by-hand" ? `Make ${name}'s avatar` : `Meet ${name}!`}
      </h1>
    </>
  );
}

/**
 * Clickable pills for the traits found in the photo. Each pill lights up as
 * its part builds on the twin and jumps straight to that control inside the
 * avatar editor when tapped.
 */
function FoundTraitPills({
  name,
  pills,
  stage,
  activePart,
  editing,
  onSelect,
}: {
  name: string;
  pills: readonly FoundTraitPill[];
  stage: TwinRevealStage;
  activePart: FoundTraitPill["part"] | null;
  editing: boolean;
  onSelect: (pill: FoundTraitPill) => void;
}) {
  const reduce = useReducedMotionConfig() ?? false;
  const snappy = useMoodTransition("snappy");
  const currentStageIndex = stageIndex(stage);

  return (
    <div
      role="group"
      aria-label={`Traits found for ${name}`}
      className="mt-4 flex flex-wrap justify-center gap-2"
    >
      {pills.map((pill) => {
        const revealed = reduce || stageIndex(pill.stage) <= currentStageIndex;
        const selected = editing && activePart === pill.part;
        return (
          <motion.button
            key={pill.id}
            type="button"
            onClick={() => onSelect(pill)}
            initial={reduce ? false : { opacity: 0.45, scale: 0.96 }}
            animate={
              revealed
                ? { opacity: 1, scale: 1 }
                : { opacity: 0.45, scale: 0.96 }
            }
            transition={snappy}
            className={cn(
              CHIP,
              CHIP_INTERACTIVE,
              "h-9 px-3.5 text-[14px]",
              selected ? CHIP_PICKED : CHIP_IDLE,
            )}
          >
            {pill.swatch && (
              <span
                aria-hidden
                className="size-3.5 shrink-0 rounded-full border border-line"
                style={{ backgroundColor: pill.swatch }}
              />
            )}
            <span>{pill.label}</span>
            <span className="sr-only"> — edit in {pill.group}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * The new look's reveal: the pet on the stage in front of its name (see
 * RevealStage), and in the panel its welcome, the traits found as pills
 * that open the editor at that part, and a button to lay the photo
 * beside it. The twin still builds part by part, then celebrates once;
 * hearts stand in for the confetti. Reduced motion shows it whole.
 */
function LambingReveal({
  name,
  species,
  photoUrl,
  traits,
  mode,
  stage,
  editing,
  showPhoto,
  onTogglePhoto,
  pills,
  activePart,
  onSelect,
  pinnedRef,
}: {
  name: string;
  species: Species;
  photoUrl: string | null;
  traits: AvatarTraits;
  mode: Mode;
  stage: TwinRevealStage;
  editing: boolean;
  showPhoto: boolean;
  onTogglePhoto: () => void;
  pills: readonly FoundTraitPill[];
  activePart: FoundTraitPill["part"] | null;
  onSelect: (pill: FoundTraitPill) => void;
  pinnedRef: RefObject<HTMLDivElement | null>;
}) {
  const avatar = useRef<PetAvatarHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const celebrated = useRef(false);
  const reduce = useReducedMotionConfig() ?? false;
  const snappy = useMoodTransition("snappy");
  const found = mode !== "by-hand";
  const whole = stage === "wag";
  const building = found && !reduce && !whole;
  const current = stageIndex(stage);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!found || reduce || !whole || celebrated.current) return;
    celebrated.current = true;
    avatar.current?.celebrate();
  }, [found, reduce, whole]);

  return (
    <>
      <RevealStage
        name={name}
        species={species}
        traits={traitsForRevealStage(traits, stage)}
        mood={moodForRevealStage(stage)}
        celebrate={found && whole}
        photoUrl={showPhoto ? photoUrl : null}
        compact={editing}
        avatarRef={avatar}
        pinnedRef={pinnedRef}
      />
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-heading text-[40px] leading-[1.05] font-semibold tracking-[-0.01em] text-ink outline-hidden"
      >
        {found ? `Meet ${name}!` : `Make ${name}'s avatar`}
      </h1>
      <p className="mt-2 text-[16px] leading-[1.55] text-ink-soft">
        {mode === "by-hand"
          ? `Pick the colors and shapes that look like ${name}.`
          : mode === "unsure"
            ? "We're not sure about this one. Check each part below and change anything that's off."
            : "Pawgaling drew this look from your photo. Tap any trait to fine-tune it."}
      </p>
      {building && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 text-[14px] font-bold text-ube-ink"
        >
          {TWIN_STAGE_LABELS[stage]}…
        </p>
      )}

      {pills.length > 0 && (
        <div
          role="group"
          aria-label={`Traits found for ${name}`}
          className="mt-4 flex flex-wrap gap-2"
        >
          {pills.map((pill) => {
            const shown = reduce || stageIndex(pill.stage) <= current;
            const picked = editing && activePart === pill.part;
            return (
              <motion.button
                key={pill.id}
                type="button"
                onClick={() => onSelect(pill)}
                initial={reduce ? false : { opacity: 0.45, scale: 0.96 }}
                animate={
                  shown
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0.45, scale: 0.96 }
                }
                transition={snappy}
                className={cn(
                  "inline-flex h-[38px] items-center gap-2 rounded-full px-3.5 text-[14.5px] font-extrabold outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                  picked
                    ? "bg-ube-tint text-ube-ink shadow-[inset_0_0_0_2px_var(--color-ube)]"
                    : "bg-snow text-ink hover:bg-ube-tint/50 lg:bg-paper",
                )}
              >
                {pill.swatch && (
                  <span
                    aria-hidden
                    className="size-4 shrink-0 rounded-full ring-2 ring-ink/8 ring-inset"
                    style={{ backgroundColor: pill.swatch }}
                  />
                )}
                <span>{pill.label}</span>
                <span className="sr-only"> — edit in {pill.group}</span>
              </motion.button>
            );
          })}
        </div>
      )}

      {photoUrl && found && (
        <button
          type="button"
          aria-pressed={showPhoto}
          onClick={onTogglePhoto}
          className="group mt-4 inline-flex items-center gap-2.5 self-start rounded-xl pr-1.5 font-heading text-[15px] font-semibold text-ube-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img
            src={photoUrl}
            alt=""
            className="size-9 rounded-[10px] object-cover group-aria-pressed:ring-2 group-aria-pressed:ring-ube"
          />
          Compare with photo
        </button>
      )}
    </>
  );
}

/**
 * Reads the optional photo, then reveals the avatar beside it as a living
 * twin built part by part. While reading, the photo sits in a polaroid with
 * a calm shimmer and checklist ticking off, and the owner can switch to
 * setting the look by hand; then the twin builds itself (body, coat, ears,
 * tail, wag) and shows the found traits as clickable pills that jump right
 * into that part of the editor. Without a photo, the editor opens on the
 * chosen breed's starting look.
 */
export function RevealStep({
  name,
  species,
  breed,
  photoUrl,
  read,
  onBack,
  onChoosePhoto,
  onSave,
  onReady,
}: {
  name: string;
  species: Species;
  breed?: string;
  photoUrl: string | null;
  read: () => Promise<TraitsReading>;
  onBack: () => void;
  onChoosePhoto: () => void;
  onSave?: (traits: AvatarTraits) => Promise<string | null>;
  onReady?: (ready: boolean) => void;
}) {
  const lambing = useLambing() !== null;
  const reduce = useReducedMotionConfig() ?? false;
  const [reading, setReading] = useState<TraitsReading | "reading" | "by-hand">(
    photoUrl ? "reading" : "by-hand",
  );
  const [attempt, setAttempt] = useState(0);
  const [ticked, setTicked] = useState(0);
  const [traits, setTraits] = useState<AvatarTraits | null>(() =>
    photoUrl ? null : defaultAvatarTraits(species, breed),
  );
  const [editing, setEditing] = useState(photoUrl === null);
  // The new look shows the pet alone until the owner asks to compare.
  const [showPhoto, setShowPhoto] = useState(!lambing);
  const [revealIndex, setRevealIndex] = useState(0);
  const [sequenceSkipped, setSequenceSkipped] = useState(false);
  const [focusTarget, setFocusTarget] = useState<TraitFocusRequest | null>(
    null,
  );
  const pinned = useRef<HTMLDivElement>(null);
  usePinnedScrollPadding(pinned, editing);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const editorHeading = useRef<HTMLHeadingElement>(null);
  // Only "Adjust the look" moves focus to the heading; clicking a trait pill
  // focuses that specific control instead.
  const openedByTap = useRef(false);
  const beat = useRef<number | undefined>(undefined);
  const startedAttempt = useRef<number | null>(null);

  const isFoundReveal =
    reading !== "reading" &&
    reading !== "by-hand" &&
    reading.status === "found";

  const activeStage: TwinRevealStage =
    !isFoundReveal || reduce || sequenceSkipped
      ? "wag"
      : TWIN_REVEAL_STAGES[
          Math.min(revealIndex, TWIN_REVEAL_STAGES.length - 1)
        ];

  // Tick the first lines while the photo is read; the last waits.
  useEffect(() => {
    if (reading !== "reading") return;
    const timer = window.setInterval(
      () =>
        setTicked((count) =>
          count < CHECKLIST.length - 1 ? count + 1 : count,
        ),
      TICK_MS,
    );
    return () => window.clearInterval(timer);
  }, [reading]);

  // Sequence the twin's parts (body -> coat -> ears -> tail -> wag) once
  // traits arrive. Reduced motion skips straight to the whole pet.
  useEffect(() => {
    if (!isFoundReveal || reduce || sequenceSkipped) return;
    if (revealIndex >= TWIN_REVEAL_STAGES.length - 1) return;
    const timer = window.setTimeout(() => {
      setRevealIndex((current) =>
        Math.min(current + 1, TWIN_REVEAL_STAGES.length - 1),
      );
    }, TWIN_STAGE_MS);
    return () => window.clearTimeout(timer);
  }, [isFoundReveal, reduce, sequenceSkipped, revealIndex]);

  useEffect(() => () => window.clearTimeout(beat.current), []);

  // Without a photo the editor is on screen from the start.
  useEffect(() => {
    if (!photoUrl) onReady?.(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One read per attempt: development runs effects twice, and each read
  // may be a live call. `read` is left out of the dependencies because the
  // flow makes a new one on every render.
  useEffect(() => {
    if (!photoUrl || startedAttempt.current === attempt) return;
    startedAttempt.current = attempt;
    void read()
      .catch((): TraitsReading => ({ status: "error" }))
      .then((result) => {
        if (startedAttempt.current !== attempt) return;
        if (result.status !== "found") {
          setReading(result);
          return;
        }
        setTraits(result.traits);
        setEditing(result.confidence < SURE_ENOUGH);
        setRevealIndex(0);
        setSequenceSkipped(false);
        setTicked(CHECKLIST.length);
        beat.current = window.setTimeout(() => {
          setReading(result);
          onReady?.(true);
        }, BEAT_MS);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, photoUrl]);

  useEffect(() => {
    if (editing && openedByTap.current) editorHeading.current?.focus();
  }, [editing]);

  async function save(confirmed: AvatarTraits) {
    // The button stays ube while saving, to show the loader, so a second
    // press is stopped here instead.
    if (!onSave || saving) return;
    setSaving(true);
    setSaveError(null);
    const error = await onSave(confirmed).catch(
      () => `We couldn't save ${name}. Check your connection and try again.`,
    );
    // On success the page moves on to Home, so only failures land here.
    if (error) {
      setSaveError(error);
      setSaving(false);
    }
  }

  function retry() {
    setTicked(0);
    setRevealIndex(0);
    setSequenceSkipped(false);
    setFocusTarget(null);
    setReading("reading");
    setAttempt((count) => count + 1);
  }

  function setByHand() {
    // A photo answer that arrives after this is ignored.
    startedAttempt.current = null;
    window.clearTimeout(beat.current);
    setTraits(defaultAvatarTraits(species, breed));
    setEditing(true);
    setSequenceSkipped(true);
    setReading("by-hand");
    onReady?.(true);
  }

  function handleSelectPill(pill: FoundTraitPill) {
    setSequenceSkipped(true);
    openedByTap.current = false;
    setEditing(true);
    setFocusTarget((current) => ({
      group: pill.group,
      part: pill.part,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  }

  if (reading === "reading" && photoUrl) {
    return (
      <>
        {/* The new look keeps the photo framed on the stage while it's
            read, as on the photo step. */}
        {lambing && <OnboardStage name={name} frame={{ photoUrl }} />}
        <Reading
          name={name}
          photoUrl={photoUrl}
          ticked={ticked}
          onBack={onBack}
          onSetByHand={setByHand}
        />
      </>
    );
  }
  // Only a photo is ever read, so this is unreachable without one.
  if (reading === "reading") return null;

  if (reading !== "by-hand" && reading.status !== "found") {
    return (
      <>
        {lambing && <OnboardStage name={name} frame={{ photoUrl }} />}
        <TraitsProblem
          problem={reading}
          name={name}
          species={species}
          onRetry={retry}
          onChoosePhoto={onChoosePhoto}
          onSetByHand={setByHand}
        />
      </>
    );
  }
  if (!traits) return null;
  const mode: Mode =
    reading === "by-hand"
      ? "by-hand"
      : reading.confidence < SURE_ENOUGH
        ? "unsure"
        : "found";

  const foundPills =
    mode !== "by-hand" ? describeFoundTraits(species, traits) : [];

  const editor = editing && (
    <fieldset
      disabled={saving}
      className="mt-6 animate-fade-up reduce-motion:animate-fade-in"
    >
      <TraitEditor
        id={EDITOR_ID}
        headingRef={editorHeading}
        species={species}
        traits={traits}
        focusTarget={focusTarget}
        onChange={(next) => {
          setSequenceSkipped(true);
          setTraits(next);
        }}
      />
    </fieldset>
  );
  const notes = (
    <>
      {saveError && (
        <p role="alert" className="mt-6 flex gap-2 font-semibold text-ink">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {saveError}
        </p>
      )}
      {!onSave && (
        <p
          className={cn(
            "mt-6 type-caption text-muted",
            !lambing && "text-center",
          )}
        >
          This is the demo, so {name} isn&apos;t saved. You&apos;ll meet the
          sample pets next.
        </p>
      )}
    </>
  );
  const confirm = onSave ? (
    <Button
      size="lg"
      className={FOOTER_PRIMARY}
      aria-busy={saving}
      onClick={() => void save(traits)}
    >
      {saving ? (
        <PawLoader tone="white" label={`Saving ${name}…`} />
      ) : (
        `Looks like ${name}!`
      )}
    </Button>
  ) : (
    <Link
      href="/home"
      className={buttonVariants({
        size: "lg",
        className: FOOTER_PRIMARY,
      })}
    >
      Looks like {name}!
    </Link>
  );
  function adjust() {
    setSequenceSkipped(true);
    setFocusTarget(null);
    openedByTap.current = true;
    setEditing(true);
  }

  if (lambing) {
    return (
      <>
        <div className="flex flex-col">
          <LambingReveal
            name={name}
            species={species}
            photoUrl={photoUrl}
            traits={traits}
            mode={mode}
            stage={activeStage}
            editing={editing}
            showPhoto={showPhoto}
            onTogglePhoto={() => setShowPhoto((current) => !current)}
            pills={foundPills}
            activePart={focusTarget?.part ?? null}
            onSelect={handleSelectPill}
            pinnedRef={pinned}
          />
          {editor}
          {notes}
        </div>
        <StepFooter>
          {!editing && (
            <button
              type="button"
              aria-expanded={false}
              onClick={adjust}
              className="self-center rounded-lg p-1.5 font-heading text-[16px] font-semibold text-ube-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              Adjust the look
            </button>
          )}
          {confirm}
        </StepFooter>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col">
        <div
          ref={pinned}
          className={cn(
            editing &&
              "sticky top-16 z-20 border-b-2 border-line bg-snow pb-4 md:top-20",
          )}
        >
          <RevealedPet
            name={name}
            species={species}
            photoUrl={photoUrl}
            traits={traits}
            mode={mode}
            stage={activeStage}
            compact={editing}
            showPhoto={showPhoto}
            onTogglePhoto={() => setShowPhoto((current) => !current)}
          />
          <p className="mx-auto mt-2 max-w-md animate-fade-up text-center type-body [animation-delay:240ms] reduce-motion:animate-fade-in">
            {mode === "by-hand"
              ? `Pick the colors and shapes that look like ${name}.`
              : mode === "unsure"
                ? "We're not sure about this one. Check each part below and change anything that's off."
                : "Pawgaling drew this look from your photo. Tap any trait to fine-tune it."}
          </p>
        </div>

        {foundPills.length > 0 && (
          <FoundTraitPills
            name={name}
            pills={foundPills}
            stage={activeStage}
            activePart={focusTarget?.part ?? null}
            editing={editing}
            onSelect={handleSelectPill}
          />
        )}

        {editor}
        {notes}
      </div>

      <StepFooter>
        {!editing && (
          <Button
            variant="secondary"
            size="lg"
            className={FOOTER_BUTTON}
            aria-expanded={false}
            onClick={adjust}
          >
            Adjust the look
          </Button>
        )}
        {confirm}
      </StepFooter>
    </>
  );
}

/**
 * While the avatar is pinned above the trait editor, scrolling to a
 * control (by keyboard focus or "scroll into view") stops below it rather
 * than behind it: the page's scroll padding follows the pinned block's
 * bottom edge, and is cleared when the editor closes.
 */
function usePinnedScrollPadding(
  ref: RefObject<HTMLDivElement | null>,
  active: boolean,
) {
  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    const root = document.documentElement;
    const update = () => {
      const top = Number.parseFloat(getComputedStyle(element).top) || 0;
      root.style.scrollPaddingTop = `${top + element.offsetHeight + 16}px`;
    };
    update();
    // Follows the block as the avatar shrinks or the text wraps, where
    // the browser can report it.
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      root.style.scrollPaddingTop = "";
    };
  }, [ref, active]);
}
