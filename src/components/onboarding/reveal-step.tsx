"use client";

import { CircleAlert } from "lucide-react";
import { motion, useReducedMotionConfig } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";

import type { TraitsReading } from "@/app/(onboarding)/onboarding/actions";
import { PetAvatar } from "@/components/avatar/pet-avatar";
import { TraitEditor } from "@/components/avatar/trait-editor";
import { AVATAR_MOODS, type PetAvatarHandle } from "@/components/avatar/types";
import { Confetti } from "@/components/design/confetti";
import { PawLoader } from "@/components/design/paw-loader";
import { useMoodTransition } from "@/components/design/screen-mood";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tick } from "@/components/ui/option-card";
import { Skeleton } from "@/components/ui/skeleton";
import { enter } from "@/lib/design/motion";
import { defaultAvatarTraits } from "@/lib/pets/avatar-presets";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";
import { TraitsProblem } from "./traits-problem";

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
  reading = false,
  className,
}: {
  photoUrl: string;
  name: string;
  /** Slides a light band across the photo while it's being read. */
  reading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border-2 border-line bg-snow p-2.5 pb-8",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-lg">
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
    </div>
  );
}

/** While the photo is read: the polaroid, the paw loader and the checklist. */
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
  return (
    <>
      <FlowQuestion stepKey="reading" title={`Looking at ${name}'s photo…`}>
        <div className="flex flex-col items-center gap-7">
          <Polaroid
            photoUrl={photoUrl}
            name={name}
            reading
            className="w-56 -rotate-2 md:w-64"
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
        <Button
          variant="secondary"
          size="lg"
          className={FOOTER_BUTTON}
          onClick={onBack}
        >
          Back
        </Button>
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
 * The big moment: the polaroid pops into the corner, the avatar scales in
 * on the celebrate spring, confetti falls and the pet celebrates. With
 * reduced motion everything only fades in, and there's no confetti or
 * celebration, just the final scene. A look set by hand gets no
 * celebration either: the owner is still making it.
 */
function RevealedPet({
  name,
  species,
  photoUrl,
  traits,
  mode,
  compact,
}: {
  name: string;
  species: Species;
  /** Missing when the owner skipped the photo. */
  photoUrl: string | null;
  traits: AvatarTraits;
  mode: Mode;
  /** Smaller while the editor is open, so the avatar stays in view. */
  compact: boolean;
}) {
  const avatar = useRef<PetAvatarHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotionConfig() ?? false;
  const pop = useMoodTransition("bouncy");
  const celebrate = useMoodTransition("celebrate");
  const celebrates = mode !== "by-hand" && !reduce;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      {/* Confetti checks the device's setting only; this also respects the
          in-app reduced motion setting. */}
      {celebrates && <Confetti />}
      {/* The size switches in one step, not animated: the 3D pet's canvas
          redraws for each new size, and a size that keeps changing could
          leave it drawn at an old one, the pet off centre or cut off. */}
      <div
        className={cn(
          "relative mx-auto w-full",
          compact ? "max-w-[220px]" : "max-w-[320px] md:max-w-[360px]",
        )}
      >
        <span
          aria-hidden
          className="absolute inset-x-[8%] top-[2%] aspect-square rounded-full bg-ube-tint"
        />
        {photoUrl && (
          <motion.div
            variants={{
              hidden: { ...enter.pop.hidden, rotate: -8 },
              shown: { ...enter.pop.shown, rotate: -8 },
            }}
            initial="hidden"
            animate="shown"
            transition={pop}
            className="absolute -top-2 -left-5 z-10 w-[26%]"
          >
            <Polaroid photoUrl={photoUrl} name={name} className="p-1.5 pb-5" />
          </motion.div>
        )}
        <motion.div
          variants={enter.pop}
          initial="hidden"
          animate="shown"
          transition={{ ...celebrate, delay: 0.12 }}
          onAnimationComplete={() => {
            if (celebrates) avatar.current?.celebrate();
          }}
          className="relative"
        >
          <PetAvatar
            stage
            ref={avatar}
            species={species}
            {...traits}
            health={100}
            energy={90}
            mood={AVATAR_MOODS.happy}
            bandage={0}
            examined={false}
            aria-label={`${name}'s avatar`}
          />
        </motion.div>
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
 * Reads the optional photo, then reveals the avatar. While reading, the
 * photo sits in a polaroid with a checklist ticking off, and the owner can
 * switch to setting the look by hand; then the avatar arrives with one
 * sentence and one main button. Without a photo, the editor opens on the
 * chosen breed's starting look. The trait editor waits behind "Adjust the
 * look", and opens by itself when the reading isn't sure or the owner sets
 * the look by hand. When the photo gives no traits, it says why and offers
 * a retry or setting the look by hand.
 *
 * `read` asks for the traits (once per attempt). `onSave` saves the pet
 * with the confirmed traits and resolves to an error to show, if any.
 * Without it (the demo), nothing is saved. `onReady` reports that the
 * avatar is on screen, so the flow can fill its progress bar.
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
  const [reading, setReading] = useState<TraitsReading | "reading" | "by-hand">(
    photoUrl ? "reading" : "by-hand",
  );
  const [attempt, setAttempt] = useState(0);
  const [ticked, setTicked] = useState(0);
  const [traits, setTraits] = useState<AvatarTraits | null>(() =>
    photoUrl ? null : defaultAvatarTraits(species, breed),
  );
  const [editing, setEditing] = useState(photoUrl === null);
  const pinned = useRef<HTMLDivElement>(null);
  usePinnedScrollPadding(pinned, editing);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const editorHeading = useRef<HTMLHeadingElement>(null);
  // Only an owner's tap moves focus to the editor; when it opens by
  // itself, focus stays on the headline.
  const openedByTap = useRef(false);
  const beat = useRef<number | undefined>(undefined);
  const startedAttempt = useRef<number | null>(null);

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
    setReading("reading");
    setAttempt((count) => count + 1);
  }

  function setByHand() {
    // A photo answer that arrives after this is ignored.
    startedAttempt.current = null;
    window.clearTimeout(beat.current);
    setTraits(defaultAvatarTraits(species, breed));
    setEditing(true);
    setReading("by-hand");
    onReady?.(true);
  }

  if (reading === "reading" && photoUrl) {
    return (
      <Reading
        name={name}
        photoUrl={photoUrl}
        ticked={ticked}
        onBack={onBack}
        onSetByHand={setByHand}
      />
    );
  }
  // Only a photo is ever read, so this is unreachable without one.
  if (reading === "reading") return null;

  if (reading !== "by-hand" && reading.status !== "found") {
    return (
      <TraitsProblem
        problem={reading}
        name={name}
        species={species}
        onRetry={retry}
        onChoosePhoto={onChoosePhoto}
        onSetByHand={setByHand}
      />
    );
  }
  if (!traits) return null;
  const mode: Mode =
    reading === "by-hand"
      ? "by-hand"
      : reading.confidence < SURE_ENOUGH
        ? "unsure"
        : "found";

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
            compact={editing}
          />
          <p className="mx-auto mt-2 max-w-md animate-fade-up text-center type-body [animation-delay:240ms] reduce-motion:animate-fade-in">
            {mode === "by-hand"
              ? `Pick the colors and shapes that look like ${name}.`
              : mode === "unsure"
                ? "We're not sure about this one. Check each part below and change anything that's off."
                : "Pawgaling drew this look from your photo."}
          </p>
        </div>

        {editing && (
          <fieldset
            disabled={saving}
            className="mt-6 animate-fade-up reduce-motion:animate-fade-in"
          >
            <TraitEditor
              id={EDITOR_ID}
              headingRef={editorHeading}
              species={species}
              traits={traits}
              onChange={setTraits}
            />
          </fieldset>
        )}

        {saveError && (
          <p role="alert" className="mt-6 flex gap-2 font-semibold text-ink">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {saveError}
          </p>
        )}
        {!onSave && (
          <p className="mt-6 text-center type-caption text-muted">
            This is the demo, so {name} isn&apos;t saved. You&apos;ll meet the
            sample pets next.
          </p>
        )}
      </div>

      <StepFooter>
        {!editing && (
          <Button
            variant="secondary"
            size="lg"
            className={FOOTER_BUTTON}
            aria-expanded={false}
            onClick={() => {
              openedByTap.current = true;
              setEditing(true);
            }}
          >
            Adjust the look
          </Button>
        )}
        {onSave ? (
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
        )}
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
