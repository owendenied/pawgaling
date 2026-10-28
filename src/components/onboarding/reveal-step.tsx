"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS, type PetAvatarHandle } from "@/components/avatar/types";
import { useMoodTransition } from "@/components/design/screen-mood";
import { Button, buttonVariants } from "@/components/ui/button";
import { fixtures } from "@/lib/ai/fixtures";
import { traitsOutputSchema } from "@/lib/ai/schemas/traits";
import { enter } from "@/lib/design/motion";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

import { StepScreen } from "./step-screen";
import { TraitEditor } from "./trait-editor";

// Mock mode answers from the recorded traits fixture after a short pause,
// so the waiting state shows as it will with a real call.
const MOCK_DELAY_MS = 1200;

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
 * Reads the photo, then reveals the avatar and lets the owner adjust it.
 *
 * `onSave` saves the pet with the confirmed traits and resolves to an
 * error to show, if any. Without it (the demo), nothing is saved.
 */
export function RevealStep({
  name,
  species,
  photoUrl,
  onBack,
  onChoosePhoto,
  onSave,
}: {
  name: string;
  species: Species;
  photoUrl: string;
  onBack: () => void;
  onChoosePhoto: () => void;
  onSave?: (traits: AvatarTraits) => Promise<string | null>;
}) {
  const [result, setResult] = useState<"reading" | "found" | "no-pet">(
    "reading",
  );
  const [traits, setTraits] = useState<AvatarTraits | null>(null);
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const output = traitsOutputSchema.parse(
        species === "dog" ? fixtures.traits.aspin : fixtures.traits.puspin,
      );
      setTraits(output.traits);
      setResult(output.traits ? "found" : "no-pet");
    }, MOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [species]);

  if (result === "reading") {
    return (
      <StepScreen mood="results" title={`Looking at ${name}'s photo…`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img
          src={photoUrl}
          alt={`Photo of ${name}`}
          className="mt-6 aspect-square w-full max-w-xs rounded-3xl border-2 border-border object-cover"
        />
        <p
          aria-live="polite"
          className="mt-4 flex items-center gap-2 text-muted-foreground"
        >
          <LoaderCircle
            aria-hidden
            className="size-5 motion-safe:animate-spin"
          />
          Picking out coat colors, ears and tail.
        </p>
      </StepScreen>
    );
  }

  if (result === "no-pet" || !traits) {
    return (
      <StepScreen mood="results" title="We couldn't find a pet in that photo">
        <p className="mt-2 text-lg text-muted-foreground">
          Try another photo where your dog or cat is easy to see.
        </p>
        <Button size="lg" className="mt-6" onClick={onChoosePhoto}>
          Choose another photo
        </Button>
      </StepScreen>
    );
  }

  return (
    <StepScreen mood="petWorld" title={`Meet ${name}!`}>
      <div className="mt-4">
        <RevealedAvatar name={name} species={species} traits={traits} />
      </div>
      <p className="mt-4 text-lg">
        Pawgaling picked this look from your photo. Change anything that&apos;s
        off.
      </p>
      <div className="mt-6">
        <TraitEditor species={species} traits={traits} onChange={setTraits} />
      </div>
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
        <p className="mt-3 text-sm text-muted-foreground">
          This is the demo, so {name} isn&apos;t saved. You&apos;ll meet the
          sample pets next.
        </p>
      )}
    </StepScreen>
  );
}
