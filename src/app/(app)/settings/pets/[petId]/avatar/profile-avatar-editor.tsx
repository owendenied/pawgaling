"use client";

import { Columns2 } from "lucide-react";
import { motion, useReducedMotionConfig } from "motion/react";
import Link from "next/link";
import { useId, useRef, useState } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { TraitEditor, type TraitGroup } from "@/components/avatar/trait-editor";
import { AVATAR_MOODS } from "@/components/avatar/types";
import { useMoodTransition } from "@/components/design/screen-mood";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { enter } from "@/lib/design/motion";
import { PET_PHOTO_HINT, PHOTO_PROBLEM_TEXT } from "@/lib/media/photo-copy";
import { PhotoError, preparePhoto } from "@/lib/media/prepare-photo";
import { uploadPhoto } from "@/lib/media/upload-media";
import type { Species } from "@/lib/types/common";
import { avatarTraitsSchema, type AvatarTraits } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import {
  readSavedAvatarPhoto,
  removePetPhoto,
  saveAvatar,
  savePetPhoto,
} from "./actions";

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
  hasPhoto = false,
  consentFirst = null,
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
  /** Whether the pet has a saved photo, so the photo button replaces it. */
  hasPhoto?: boolean;
  /**
   * The consent screen, when the owner must agree to the current wording
   * before uploading: the photo button goes there instead.
   */
  consentFirst?: string | null;
}) {
  const [traits, setTraits] = useState(() =>
    avatarTraitsSchema.parse(initialTraits),
  );
  const [comparing, setComparing] = useState(
    Boolean(photoUrl) && initialCompare,
  );
  const [pending, setPending] = useState<"save" | "photo" | "upload" | null>(
    null,
  );
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const gentle = useMoodTransition("gentle");
  const showingPhoto = Boolean(photoUrl) && comparing;
  const fileInput = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const photoLabel = hasPhoto ? "Replace photo" : "Add a photo";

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

  // Same path as onboarding: cleaned in the browser (which drops the
  // location and other metadata), uploaded straight to private storage,
  // then saved on the pet. The page refreshes with the new photo's link.
  async function addPhoto(file: File | undefined) {
    if (!file || pending || !saving) return;
    setPending("upload");
    setFeedback(null);
    try {
      const photoPath = await uploadPhoto(await preparePhoto(file));
      const result = await savePetPhoto({ petId, photoPath });
      if ("error" in result) {
        setFeedback({ source: "photo", error: true, message: result.error });
      } else {
        setComparing(true);
        setFeedback({
          source: "photo",
          error: false,
          message: `${name}’s photo was saved.`,
        });
      }
    } catch (error) {
      setFeedback({
        source: "photo",
        error: true,
        message:
          error instanceof PhotoError
            ? PHOTO_PROBLEM_TEXT[error.problem]
            : `We couldn’t upload ${name}’s photo. Check your connection and try again.`,
      });
    } finally {
      setPending(null);
    }
  }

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
            "overflow-hidden rounded-stage bg-sky-tint p-3",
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
        {saving && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-start gap-3">
              {consentFirst ? (
                <Link
                  href={consentFirst}
                  aria-describedby={hintId}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {photoLabel}
                </Link>
              ) : (
                <>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    hidden
                    data-testid="pet-photo-input"
                    onChange={(event) => {
                      void addPhoto(event.target.files?.[0]);
                      // Lets the owner pick the same file again after an error.
                      event.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pending !== null}
                    aria-describedby={hintId}
                    onClick={() => fileInput.current?.click()}
                  >
                    {pending === "upload" ? "Uploading photo…" : photoLabel}
                  </Button>
                </>
              )}
              {canReadPhoto && (
                <>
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
                </>
              )}
            </div>
            <p id={hintId} className="type-caption text-muted">
              {PET_PHOTO_HINT}
              {hasPhoto && " Replacing the photo deletes the old one."}
            </p>
          </div>
        )}
        {feedback?.source === "photo" && (
          <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>
        )}
        <fieldset disabled={pending !== null} className="min-w-0">
          <TraitEditor
            species={species}
            traits={traits}
            initialGroup={initialGroup}
            onChange={(next) => {
              setTraits(avatarTraitsSchema.parse(next));
              setFeedback(null);
            }}
          />
        </fieldset>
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
            Avatar changes in the demo are temporary, and photos can’t be added.
          </p>
        )}
        {feedback?.source === "save" && (
          <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>
        )}
      </div>
    </div>
  );
}
