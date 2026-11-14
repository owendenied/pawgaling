"use client";

import { Camera, CircleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import {
  PhotoError,
  preparePhoto,
  type PhotoProblem,
} from "@/lib/media/prepare-photo";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { StepScreen } from "./step-screen";

export interface PetDraft {
  name: string;
  species: Species | null;
  /** Object URL of the cleaned photo. */
  photoUrl: string | null;
  suggestFromPhoto: boolean;
}

const PROBLEM_TEXT: Record<PhotoProblem, string> = {
  "not-image": "That file isn't a photo. Choose a JPG or PNG.",
  "too-big": "That photo is over 15 MB. Choose a smaller one.",
  unreadable: "We couldn't open that photo. Try a JPG or PNG.",
};

const SPECIES_OPTIONS = [
  { value: "dog", label: "Dog" },
  { value: "cat", label: "Cat" },
] as const;

/** The pet's name, whether it's a dog or a cat, and a photo. */
export function PhotoStep({
  draft,
  onChange,
  onPhoto,
  onRemovePhoto,
  onBack,
  onContinue,
  readingBusy = false,
}: {
  draft: PetDraft;
  onChange: (changes: Partial<Omit<PetDraft, "photoUrl">>) => void;
  onPhoto: (photo: Blob) => void;
  onRemovePhoto: () => void;
  /** Missing when there's no step before this one. */
  onBack?: () => void;
  onContinue: () => void;
  /** True when today's photo reading is nearly used up. */
  readingBusy?: boolean;
}) {
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState<PhotoProblem | null>(null);
  const ready =
    draft.name.trim() !== "" && draft.species !== null && !preparing;

  async function pick(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    setProblem(null);
    try {
      onPhoto(await preparePhoto(file));
    } catch (error) {
      setProblem(error instanceof PhotoError ? error.problem : "unreadable");
    } finally {
      setPreparing(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (ready) onContinue();
  }

  return (
    <StepScreen mood="results" title="Add your pet">
      <form className="mt-6 flex flex-col gap-6" onSubmit={submit}>
        <label className="flex flex-col gap-2 font-extrabold">
          Your pet&apos;s name
          <input
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            maxLength={40}
            autoComplete="off"
            required
            className="h-12 rounded-xl border-2 border-input bg-card px-4 font-normal outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          />
        </label>

        <ChoicePills
          legend="Dog or cat?"
          name="species"
          options={SPECIES_OPTIONS}
          value={draft.species}
          onChange={(species) => onChange({ species })}
        />

        <div className="flex flex-col gap-3">
          <p className="font-extrabold">
            Pet photo <span className="font-normal text-muted">(optional)</span>
          </p>
          <p id="photo-hint" className="-mt-2 text-muted">
            Just your pet, in good light, facing the camera. No people&apos;s
            faces.
          </p>
          {readingBusy && (
            <p className="text-muted">
              Photo reading is busy today. If it can&apos;t read yours, you can
              set the look yourself.
            </p>
          )}
          {draft.photoUrl && (
            // A local preview of the cleaned photo; there's nothing for the
            // image optimizer to do with a blob URL.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={draft.photoUrl}
              alt={`Photo of ${draft.name.trim() || "your pet"}`}
              className="aspect-square w-full max-w-xs rounded-3xl border-2 border-border object-cover"
            />
          )}
          <input
            id="photo"
            type="file"
            accept="image/*"
            disabled={preparing}
            aria-describedby="photo-hint"
            className="peer sr-only"
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              // Lets the owner pick the same file again after an error.
              event.target.value = "";
            }}
          />
          <label
            htmlFor="photo"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "cursor-pointer self-start peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube",
            )}
          >
            <Camera aria-hidden />
            {draft.photoUrl ? "Choose another photo" : "Choose a photo"}
          </label>
          {draft.photoUrl && (
            <>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.suggestFromPhoto}
                  onChange={(event) =>
                    onChange({ suggestFromPhoto: event.target.checked })
                  }
                  className="size-4 accent-ube"
                />
                Use this photo to suggest an avatar
              </label>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setProblem(null);
                  onRemovePhoto();
                }}
                className="self-start"
                disabled={preparing}
              >
                Remove photo
              </Button>
            </>
          )}
          <p aria-live="polite" className="text-muted">
            {preparing ? "Getting the photo ready…" : ""}
          </p>
          {problem && (
            <p role="alert" className="flex gap-2">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              {PROBLEM_TEXT[problem]}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          {onBack && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={onBack}
            >
              Back
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={!ready}>
            Continue
          </Button>
        </div>
      </form>
    </StepScreen>
  );
}
