"use client";

import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";

import { useMoodTransition } from "@/components/design/screen-mood";
import { Button } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import type {
  CardPiiDetectionResult,
  RedactionBox,
} from "@/lib/media/redact-card";
import { cn } from "@/lib/utils";

export interface CardRedactionPreviewProps {
  photoUrl: string;
  petName: string;
  imageWidth: number;
  imageHeight: number;
  checking: boolean;
  status: CardPiiDetectionResult["status"] | null;
  boxes: readonly RedactionBox[];
  onToggleBox: (id: string) => void;
  onSetAllBoxes: (enabled: boolean) => void;
  onToggleHeaderCover: () => void;
  hasHeaderCover: boolean;
  onDimensionsLoaded?: (width: number, height: number) => void;
}

/**
 * Calm preview of a vaccine card photo with suggested on-phone blackout
 * boxes over detected personal details. Every box can be toggled directly
 * on the image or from the accessible chip list below it, and the owner
 * can always toggle boxes off or proceed as is.
 */
export function CardRedactionPreview({
  photoUrl,
  petName,
  imageWidth,
  imageHeight,
  checking,
  status,
  boxes,
  onToggleBox,
  onSetAllBoxes,
  onToggleHeaderCover,
  hasHeaderCover,
  onDimensionsLoaded,
}: CardRedactionPreviewProps) {
  const transition = useMoodTransition("snappy");
  const enabledCount = boxes.filter((box) => box.enabled).length;
  const canPlaceOverlays = imageWidth > 0 && imageHeight > 0;

  let statusMessage = "";
  if (checking) {
    statusMessage = "Checking for personal details on your phone…";
  } else if (boxes.length > 0 && enabledCount > 0) {
    statusMessage = `${enabledCount} ${enabledCount === 1 ? "detail" : "details"} will be blacked out on your phone before upload. Tap any box to turn it on or off.`;
  } else if (boxes.length > 0) {
    statusMessage =
      "All blackout boxes are off. Turn any box back on, or continue as is.";
  } else if (status === "none") {
    statusMessage =
      "No personal details spotted automatically. You can cover the top of the card or continue.";
  } else if (status === "unavailable") {
    statusMessage =
      "Automatic check isn't available on this device. Make sure names and addresses are cropped out, or cover the top of the card before scanning.";
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-center rounded-card bg-cloud p-2">
        {/* Tight wrapper hugs the rendered photo so percentage blackout boxes
            align with the text at every viewport width. */}
        <div className="relative inline-block max-w-full overflow-hidden rounded-2xl">
          {/* A local preview of the cleaned photo; there's nothing for the
              image optimizer to do with a blob URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt={`Photo of ${petName}'s card`}
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              if (naturalWidth > 0 && naturalHeight > 0) {
                onDimensionsLoaded?.(naturalWidth, naturalHeight);
              }
            }}
            className="block max-h-96 max-w-full object-contain"
          />

          {canPlaceOverlays &&
            boxes.map((box) => (
              <motion.button
                key={box.id}
                type="button"
                aria-pressed={box.enabled}
                aria-label={
                  box.enabled
                    ? `${box.label} blacked out. Turn off to show.`
                    : `${box.label} shown. Turn on to black out.`
                }
                onClick={() => onToggleBox(box.id)}
                transition={transition}
                style={{
                  left: `${(box.x / imageWidth) * 100}%`,
                  top: `${(box.y / imageHeight) * 100}%`,
                  width: `${(box.width / imageWidth) * 100}%`,
                  height: `${(box.height / imageHeight) * 100}%`,
                }}
                className={cn(
                  "absolute rounded-md outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                  box.enabled
                    ? "border-2 border-black bg-black"
                    : "border-2 border-dashed border-ube bg-ube-tint/35",
                )}
              />
            ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border-2 border-line bg-snow p-4">
        <p
          aria-live="polite"
          className="flex items-start gap-2 type-caption text-ink-soft"
        >
          <ShieldCheck
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-ube-ink"
          />
          <span>{statusMessage || "Card photo cleaned on your phone."}</span>
        </p>

        {boxes.length > 0 && (
          <div
            role="group"
            aria-label="Blackout boxes"
            className="flex flex-wrap gap-2"
          >
            {boxes.map((box, index) => (
              <button
                key={box.id}
                type="button"
                aria-pressed={box.enabled}
                onClick={() => onToggleBox(box.id)}
                className={cn(
                  CHIP,
                  CHIP_INTERACTIVE,
                  box.enabled ? CHIP_PICKED : CHIP_IDLE,
                )}
              >
                {box.enabled ? (
                  <EyeOff aria-hidden className="size-4 shrink-0" />
                ) : (
                  <Eye aria-hidden className="size-4 shrink-0" />
                )}
                <span>
                  {box.label}
                  {boxes.filter((item) => item.label === box.label).length > 1
                    ? ` ${index + 1}`
                    : ""}
                  {box.enabled ? " · Hidden" : " · Shown"}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-pressed={hasHeaderCover}
            disabled={!canPlaceOverlays}
            onClick={onToggleHeaderCover}
          >
            {hasHeaderCover ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
            {hasHeaderCover ? "Remove top cover" : "Cover top of card"}
          </Button>

          {boxes.length > 1 && enabledCount < boxes.length && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onSetAllBoxes(true)}
            >
              Black out all
            </Button>
          )}

          {boxes.length > 0 && enabledCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onSetAllBoxes(false)}
            >
              Turn all off
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
