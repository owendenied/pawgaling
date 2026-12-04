"use client";

import { Camera, CircleAlert } from "lucide-react";
import { useState, type DragEvent } from "react";

import { PawLoader } from "@/components/design/paw-loader";
import { useLambing } from "@/components/lambing/look-context";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import {
  PhotoError,
  preparePhoto,
  type PhotoProblem,
} from "@/lib/media/prepare-photo";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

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

/**
 * One large dashed drop area for the pet's optional photo: tap it to take
 * or choose one (or drop a file on it on a computer). Once chosen, the
 * photo fills the area, and tapping again swaps it. The owner decides
 * whether the photo suggests the avatar, or removes it again.
 */
export function PhotoStep({
  name,
  photoUrl,
  suggestFromPhoto,
  onSuggestFromPhoto,
  onPhoto,
  onRemovePhoto,
  onBack,
  onContinue,
  readingBusy = false,
  focusOnMount = true,
}: {
  name: string;
  photoUrl: string | null;
  /** Whether the photo is read to suggest the avatar's look. */
  suggestFromPhoto: boolean;
  onSuggestFromPhoto: (suggest: boolean) => void;
  onPhoto: (photo: Blob) => void;
  onRemovePhoto: () => void;
  onBack: () => void;
  onContinue: () => void;
  /** True when today's photo reading is nearly used up. */
  readingBusy?: boolean;
  focusOnMount?: boolean;
}) {
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState<PhotoProblem | null>(null);
  const [dragging, setDragging] = useState(false);
  // The photo is optional: without one, the owner sets the look by hand.
  // The new look says so with its own button, so Continue waits for a
  // photo there.
  const lambing = useLambing() !== null;
  const ready = !preparing && (!lambing || photoUrl !== null);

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

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void pick(event.dataTransfer.files[0]);
  }

  return (
    <>
      <FlowQuestion
        stepKey="photo"
        title={`Add a photo of ${name}`}
        description={
          <p id="photo-hint">
            Optional. Just your pet, in good light, facing the camera. No
            people&apos;s faces.
          </p>
        }
        focusOnMount={focusOnMount}
      >
        <div className="flex flex-col gap-4">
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
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={drop}
            className={cn(
              "relative mx-auto flex aspect-square w-full max-w-[360px] cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden border-dashed text-center",
              "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
              lambing
                ? "rounded-[32px] border-[2.5px] p-6 lg:aspect-[4/3] lg:max-w-none"
                : "rounded-stage border-2",
              photoUrl
                ? cn("border-transparent", lambing ? "bg-paper" : "bg-cloud")
                : dragging
                  ? "border-ube bg-ube-tint"
                  : lambing
                    ? "border-paper-faint/45 bg-snow transition-colors duration-150 hover:bg-ube-tint/40"
                    : "border-input bg-cloud hover:bg-ube-tint",
            )}
          >
            {photoUrl ? (
              <>
                {/* A local preview of the cleaned photo; there's nothing for
                    the image optimizer to do with a blob URL. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt={`Photo of ${name}`}
                  className="absolute inset-0 size-full animate-fade-in object-cover"
                />
                <span
                  className={cn(
                    "absolute bottom-4 inline-flex items-center gap-2 rounded-full px-4 text-ink",
                    lambing
                      ? "h-[34px] bg-snow/95 font-heading text-[15px] font-semibold"
                      : "h-10 border-2 border-line bg-snow text-[15px] font-bold",
                  )}
                >
                  <Camera aria-hidden className="size-4" />
                  Change photo
                </span>
              </>
            ) : lambing ? (
              <>
                <span className="flex size-16 items-center justify-center rounded-full bg-ube-tint text-ube-ink">
                  <Camera aria-hidden className="size-7" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-heading text-[20px] font-semibold text-ink">
                    Take or choose a photo
                  </span>
                  <span className="text-[14px] font-bold text-muted">
                    JPG or PNG, up to 15 MB
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="flex size-20 items-center justify-center rounded-full bg-ube text-white">
                  <Camera aria-hidden className="size-9" />
                </span>
                <span className="font-heading text-[19px] font-semibold text-ube-ink">
                  Add a photo
                </span>
              </>
            )}
            {preparing && (
              <span className="absolute inset-0 flex items-center justify-center bg-snow/85">
                <PawLoader label="Getting the photo ready…" showLabel />
              </span>
            )}
          </label>

          {photoUrl && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <label className="flex min-h-11 items-center gap-2 font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={suggestFromPhoto}
                  onChange={(event) => onSuggestFromPhoto(event.target.checked)}
                  className="size-5 accent-ube"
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
                disabled={preparing}
                className={
                  lambing
                    ? "font-heading text-[16px] font-semibold text-ube-ink"
                    : undefined
                }
              >
                Remove photo
              </Button>
            </div>
          )}

          {readingBusy && (
            <p className="text-center type-caption text-muted">
              Photo reading is busy today. If it can&apos;t read yours, you can
              set the look yourself.
            </p>
          )}
          {problem && (
            <p role="alert" className="flex gap-2 font-semibold text-ink">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              {PROBLEM_TEXT[problem]}
            </p>
          )}
        </div>
      </FlowQuestion>
      <StepFooter>
        {lambing ? (
          // Without a photo, the owner sets the look by hand on the next
          // step; the header's chevron goes back.
          !photoUrl && (
            <button
              type="button"
              onClick={onContinue}
              disabled={preparing}
              className="self-center rounded-lg p-1.5 font-heading text-[16px] font-semibold text-ube-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid disabled:text-muted"
            >
              Set the look yourself
            </button>
          )
        ) : (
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
          size="lg"
          className={FOOTER_PRIMARY}
          disabled={!ready}
          onClick={() => {
            if (ready) onContinue();
          }}
        >
          Continue
        </Button>
      </StepFooter>
    </>
  );
}
