"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { TraitEditor } from "@/components/avatar/trait-editor";
import { AVATAR_MOODS, type PetAvatarHandle } from "@/components/avatar/types";
import { useMoodTransition } from "@/components/design/screen-mood";
import { Button, buttonVariants } from "@/components/ui/button";
import type { TraitsReading } from "@/app/(onboarding)/onboarding/actions";
import { enter } from "@/lib/design/motion";
import { defaultAvatarTraits } from "@/lib/pets/avatar-presets";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

import { StepScreen } from "./step-screen";
import { TraitsProblem } from "./traits-problem";

// Below this, the owner is asked to check each trait.
const SURE_ENOUGH = 0.6;

function RevealedAvatar({
  name,
  species,
  traits,
}: {
  name: string;
  species: Species;
  traits: AvatarTraits;
}) {
  const avatar = useRef<PetAvatarHandle>(null);
  const transition = useMoodTransition("bouncy");
  return (
    <motion.div
      variants={enter.pop}
      initial="hidden"
      animate="shown"
      transition={transition}
      onAnimationComplete={() => avatar.current?.celebrate()}
    >
      <PetAvatar
        ref={avatar}
        species={species}
        {...traits}
        health={100}
        energy={90}
        mood={AVATAR_MOODS.happy}
        bandage={0}
        examined={false}
        aria-label={`${name}'s avatar`}
        className="mx-auto max-w-xs"
      />
    </motion.div>
  );
}

/**
 * Reveals the selected breed's starting look or reads the optional
 * photo. The owner can switch to hand editing before the read finishes.
 *
 * `read` asks for the traits (once per attempt). `onSave` saves the pet
 * with the confirmed traits and resolves to an error to show, if any.
 * Without it (the demo), nothing is saved.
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
}: {
  name: string;
  species: Species;
  breed?: string;
  photoUrl: string | null;
  read: () => Promise<TraitsReading>;
  onBack: () => void;
  onChoosePhoto: () => void;
  onSave?: (traits: AvatarTraits) => Promise<string | null>;
}) {
  const [reading, setReading] = useState<TraitsReading | "reading" | "by-hand">(
    photoUrl ? "reading" : "by-hand",
  );
  const [attempt, setAttempt] = useState(0);
  const [traits, setTraits] = useState<AvatarTraits | null>(() =>
    photoUrl ? null : defaultAvatarTraits(species, breed),
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function save(confirmed: AvatarTraits) {
    if (!onSave) return;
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

  const startedAttempt = useRef<number | null>(null);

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
        if (result.status === "found") setTraits(result.traits);
        setReading(result);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, photoUrl]);

  function retry() {
    setReading("reading");
    setAttempt((count) => count + 1);
  }

  function setByHand() {
    startedAttempt.current = null;
    setTraits(defaultAvatarTraits(species, breed));
    setReading("by-hand");
  }

  if (reading === "reading") {
    return (
      <StepScreen mood="results" title={`Looking at ${name}'s photo…`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img
          src={photoUrl ?? undefined}
          alt={`Photo of ${name}`}
          className="mt-6 aspect-square w-full max-w-xs rounded-3xl border-2 border-border object-cover"
        />
        <p
          aria-live="polite"
          className="mt-4 flex items-center gap-2 text-muted"
        >
          <LoaderCircle
            aria-hidden
            className="size-5 motion-safe:animate-spin"
          />
          Picking out coat colors, ears and tail.
        </p>
        <Button
          variant="secondary"
          onClick={setByHand}
          className="mt-5 self-start"
        >
          Set the look yourself
        </Button>
      </StepScreen>
    );
  }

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
  const unsure = reading !== "by-hand" && reading.confidence < SURE_ENOUGH;

  return (
    <StepScreen
      mood="petWorld"
      title={reading === "by-hand" ? `Make ${name}'s avatar` : `Meet ${name}!`}
    >
      <div className="mt-4">
        <RevealedAvatar name={name} species={species} traits={traits} />
      </div>
      <p className="mt-4 text-lg">
        {reading === "by-hand"
          ? `Pick the colors and shapes that look like ${name}.`
          : unsure
            ? "We're not sure about this one. Check each part below and change anything that's off."
            : "Pawgaling picked this look from your photo. Change anything that's off."}
      </p>
      <fieldset disabled={saving} className="mt-6">
        <TraitEditor species={species} traits={traits} onChange={setTraits} />
      </fieldset>
      {saveError && (
        <p role="alert" className="mt-6 flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {saveError}
        </p>
      )}
      <div className="mt-8 flex gap-3">
        <Button
          variant="secondary"
          size="lg"
          onClick={onBack}
          disabled={saving}
        >
          Back
        </Button>
        {onSave ? (
          <Button
            size="lg"
            className="flex-1"
            disabled={saving}
            onClick={() => void save(traits)}
          >
            {saving ? `Saving ${name}…` : `Looks like ${name}!`}
          </Button>
        ) : (
          <Link
            href="/home"
            className={buttonVariants({ size: "lg", className: "flex-1" })}
          >
            Looks like {name}!
          </Link>
        )}
      </div>
      {!onSave && (
        <p className="mt-3 text-sm text-muted">
          This is the demo, so {name} isn&apos;t saved. You&apos;ll meet the
          sample pets next.
        </p>
      )}
    </StepScreen>
  );
}
