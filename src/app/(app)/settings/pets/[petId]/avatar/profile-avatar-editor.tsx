"use client";

import { Columns2 } from "lucide-react";
import { motion, useReducedMotionConfig } from "motion/react";
import { useRef, useState } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { TraitEditor, type TraitGroup } from "@/components/avatar/trait-editor";
import { AVATAR_MOODS, type PetAvatarHandle } from "@/components/avatar/types";
import { useMoodTransition } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { RevealStage } from "@/components/onboarding/reveal-stage";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { enter } from "@/lib/design/motion";
import type { Species } from "@/lib/types/common";
import { avatarTraitsSchema, type AvatarTraits } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { readSavedAvatarPhoto, removePetPhoto, saveAvatar } from "./actions";

type Feedback = { source: "save" | "photo"; error: boolean; message: string };

export function ProfileAvatarEditor({
  petId,
  name,
  species,
  initialTraits,
  photoUrl = null,
  initialGroup = "shape",
  initialCompare = false,
  saving,
  canReadPhoto,
}: {
  petId: string;
  name: string;
  species: Species;
  initialTraits: AvatarTraits;
  /** Short-lived signed URL for the pet's saved profile photo, when present. */
  photoUrl?: string | null;
  /** Optional starting tab when opened from a specific trait link. */
  initialGroup?: TraitGroup;
  /** Opens side-by-side comparison immediately when a saved photo exists. */
  initialCompare?: boolean;
  saving: boolean;
  canReadPhoto: boolean;
}) {
  const [traits, setTraits] = useState(() =>
    avatarTraitsSchema.parse(initialTraits),
  );
  const [comparing, setComparing] = useState(
    Boolean(photoUrl) && initialCompare,
  );
  const [pending, setPending] = useState<"save" | "photo" | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const gentle = useMoodTransition("gentle");
  const showingPhoto = Boolean(photoUrl) && comparing;
  const lambing = useLambing() !== null;
  const avatar = useRef<PetAvatarHandle>(null);
  const pinned = useRef<HTMLDivElement>(null);

  async function save() {
    if (pending || !saving) return;
    setPending("save");
    setFeedback(null);
    try {
      const result = await saveAvatar({ petId, traits });
      setFeedback(
        "error" in result
          ? { source: "save", error: true, message: result.error }
          : {
              source: "save",
              error: false,
              message: `${name}’s avatar was saved.`,
            },
      );
    } catch {
      setFeedback({
        source: "save",
        error: true,
        message: "We couldn’t save the avatar. Try again.",
      });
    } finally {
      setPending(null);
    }
  }

  async function readPhoto() {
    if (pending || !canReadPhoto) return;
    setPending("photo");
    setFeedback(null);
    try {
      const result = await readSavedAvatarPhoto(petId);
      if (result.status === "found") {
        setTraits((current) =>
          avatarTraitsSchema.parse({
            ...result.traits,
            customSkin: current.customSkin,
          }),
        );
        setFeedback({
          source: "photo",
          error: false,
          message: "Check the suggested look and save when it’s ready.",
        });
      } else {
        const message =
          result.status === "no-pet" || result.status === "other-species"
            ? `We couldn’t identify ${name} in the saved photo. You can edit the look below.`
            : "We couldn’t read the saved photo right now. Try again or edit the look below.";
        setFeedback({ source: "photo", error: true, message });
      }
    } catch {
      setFeedback({
        source: "photo",
        error: true,
        message:
          "We couldn’t read the saved photo. Try again or edit the look below.",
      });
    } finally {
      setPending(null);
    }
  }

  const editor = (
    <fieldset disabled={pending !== null} className="min-w-0">
      <TraitEditor
        species={species}
        traits={traits}
        initialGroup={initialGroup}
        hideHeading={lambing}
        onChange={(next) => {
          setTraits(avatarTraitsSchema.parse(next));
          setFeedback(null);
        }}
      />
    </fieldset>
  );
  const photoTools = canReadPhoto && (
    <div className="flex flex-wrap items-start gap-3">
      <Button
        type="button"
        variant="secondary"
        disabled={pending !== null}
        onClick={() => void readPhoto()}
      >
        {pending === "photo"
          ? "Reading saved photo…"
          : "Suggest from saved photo"}
      </Button>
      <ConfirmDeleteButton
        label="Delete photo"
        title={`Delete ${name}’s photo?`}
        description={`The photo is removed from Pawgaling for good. ${name}’s avatar keeps its look. This can’t be undone.`}
        confirmLabel="Delete photo"
        action={removePetPhoto.bind(null, petId)}
      />
    </div>
  );

  // The new look: the pet in front of its name on the stage (heading the
  // step on phones, pinned small so every change stays in view), drawn
  // from the traits being edited, and the editor in the panel.
  if (lambing)
    return (
      <FlowShell
        noPet
        closeHref="/settings"
        closeLabel="Back to Settings"
        mood="results"
        aside={
          photoUrl && (
            <button
              type="button"
              aria-pressed={showingPhoto}
              onClick={() => setComparing((current) => !current)}
              className="rounded-md font-heading text-[15px] font-semibold text-ube-ink underline decoration-ube-tint decoration-2 underline-offset-[5px] outline-hidden hover:decoration-ube focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid aria-pressed:decoration-ube"
            >
              {showingPhoto ? "Hide the photo" : "Compare with photo"}
            </button>
          )
        }
        footer={
          <>
            <Button
              type="button"
              size="lg"
              disabled={!saving || pending !== null}
              onClick={() => void save()}
            >
              {pending === "save" ? "Saving…" : "Save the look"}
            </Button>
            {feedback?.source === "save" && (
              <p
                role={feedback.error ? "alert" : "status"}
                className="text-center text-[14px] font-bold text-ink"
              >
                {feedback.message}
              </p>
            )}
          </>
        }
      >
        <RevealStage
          name={name}
          species={species}
          traits={traits}
          mood={AVATAR_MOODS.neutral}
          celebrate={false}
          photoUrl={showingPhoto ? photoUrl : null}
          compact
          avatarRef={avatar}
          pinnedRef={pinned}
        />
        <FlowQuestion stepKey="look" title={`${name}’s look`}>
          {editor}
          {photoTools}
          {feedback?.source === "photo" && (
            <p
              role={feedback.error ? "alert" : "status"}
              className="text-[15px] font-bold text-ink"
            >
              {feedback.message}
            </p>
          )}
          {!saving && (
            <p className="text-[14px] leading-normal font-bold text-muted">
              Avatar changes in the demo are temporary.
            </p>
          )}
        </FlowQuestion>
      </FlowShell>
    );

  return (
    // The pet stays in view while the owner edits: a short strip stuck
    // under the top bar on phones, its own sticky column on desktop.
    <div
      className={cn(
        "flex flex-col gap-6 lg:grid lg:items-start lg:gap-10",
        showingPhoto
          ? "lg:grid-cols-[380px_minmax(0,1fr)]"
          : "lg:grid-cols-[340px_minmax(0,1fr)]",
      )}
    >
      <div className="sticky top-16 z-10 -mx-4 flex flex-col gap-3 bg-canvas px-4 pb-2 lg:top-8 lg:mx-0 lg:bg-transparent lg:px-0">
        <div
          data-compare-photo={showingPhoto ? "on" : "off"}
          className={cn(
            "rounded-stage bg-sky-tint p-3",
            showingPhoto && "grid grid-cols-2 items-center gap-3",
          )}
        >
          {showingPhoto && photoUrl && (
            <motion.figure
              variants={enter.pop}
              initial={reduceMotion ? false : "hidden"}
              animate="shown"
              transition={gentle}
              className="rounded-xl border-2 border-line bg-snow p-1.5 pb-2.5 shadow-polaroid"
            >
              <div className="overflow-hidden rounded-lg bg-cloud">
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed storage photo */}
                <img
                  src={photoUrl}
                  alt={`Photo of ${name}`}
                  className="aspect-square w-full object-cover"
                />
              </div>
              <figcaption className="mt-1.5 truncate text-center font-heading text-[13px] font-semibold text-muted">
                Photo
              </figcaption>
            </motion.figure>
          )}
          <PetAvatar
            stage
            {...traits}
            species={species}
            health={100}
            energy={90}
            mood={AVATAR_MOODS.neutral}
            bandage={0}
            examined={false}
            aria-label={`${name}'s avatar`}
            className={cn(
              "mx-auto",
              showingPhoto ? "max-w-36 lg:max-w-44" : "max-w-40 lg:max-w-xs",
            )}
          />
        </div>
        {photoUrl && (
          <button
            type="button"
            aria-pressed={showingPhoto}
            onClick={() => setComparing((current) => !current)}
            className={cn(
              CHIP,
              CHIP_INTERACTIVE,
              "self-center",
              showingPhoto ? CHIP_PICKED : CHIP_IDLE,
            )}
          >
            <Columns2 aria-hidden className="size-4" />
            Compare with photo
          </button>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        {photoTools}
        {feedback?.source === "photo" && (
          <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>
        )}
        {editor}
        {saving ? (
          <Button
            type="button"
            size="lg"
            className="w-full sm:w-auto sm:self-start"
            disabled={pending !== null}
            onClick={() => void save()}
          >
            {pending === "save" ? "Saving avatar…" : "Save avatar"}
          </Button>
        ) : (
          <p className="type-caption text-muted">
            Avatar changes in the demo are temporary.
          </p>
        )}
        {feedback?.source === "save" && (
          <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>
        )}
      </div>
    </div>
  );
}
