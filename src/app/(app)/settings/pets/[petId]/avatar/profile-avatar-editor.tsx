"use client";

import { useState } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { TraitEditor } from "@/components/avatar/trait-editor";
import { AVATAR_MOODS } from "@/components/avatar/types";
import { Button } from "@/components/ui/button";
import type { Species } from "@/lib/types/common";
import { avatarTraitsSchema, type AvatarTraits } from "@/lib/types/pet";

import { readSavedAvatarPhoto, saveAvatar } from "./actions";

type Feedback = { source: "save" | "photo"; error: boolean; message: string };

export function ProfileAvatarEditor({
  petId,
  name,
  species,
  initialTraits,
  saving,
  canReadPhoto,
}: {
  petId: string;
  name: string;
  species: Species;
  initialTraits: AvatarTraits;
  saving: boolean;
  canReadPhoto: boolean;
}) {
  const [traits, setTraits] = useState(() =>
    avatarTraitsSchema.parse(initialTraits),
  );
  const [pending, setPending] = useState<"save" | "photo" | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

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

  return (
    <div className="mt-3 flex flex-col gap-5">
      <div className="rounded-3xl bg-wall p-3">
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
          className="mx-auto max-w-xs"
        />
      </div>
      {canReadPhoto && (
        <Button
          type="button"
          variant="secondary"
          className="self-start"
          disabled={pending !== null}
          onClick={() => void readPhoto()}
        >
          {pending === "photo"
            ? "Reading saved photo…"
            : "Suggest from saved photo"}
        </Button>
      )}
      {feedback?.source === "photo" && (
        <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>
      )}
      <fieldset disabled={pending !== null} className="min-w-0">
        <TraitEditor
          species={species}
          traits={traits}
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
          className="self-start"
          disabled={pending !== null}
          onClick={() => void save()}
        >
          {pending === "save" ? "Saving avatar…" : "Save avatar"}
        </Button>
      ) : (
        <p className="text-sm text-muted">
          Avatar changes in the demo are temporary.
        </p>
      )}
      {feedback?.source === "save" && (
        <p role={feedback.error ? "alert" : "status"}>{feedback.message}</p>
      )}
    </div>
  );
}
