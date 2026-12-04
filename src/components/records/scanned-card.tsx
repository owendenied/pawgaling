"use client";

import { ShieldCheck } from "lucide-react";

import type { RedactionBox } from "@/lib/media/redact-card";
import { cn } from "@/lib/utils";

/** "Owner name", "Address" → "Owner name and address covered". */
function coveredLine(labels: readonly string[]): string | null {
  if (labels.length === 0) return null;
  const words = labels.map((label, index) =>
    index === 0 ? label : label.toLowerCase(),
  );
  const list =
    words.length === 1
      ? words[0]
      : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
  return `${list} covered`;
}

/**
 * The new look's picture of the card being checked: the photo as it was
 * read, with the boxes the owner kept on drawn black over it, in a paper
 * frame. A note names what's covered, so the owner can see the card went
 * out without them.
 */
export function ScannedCard({
  photoUrl,
  petName,
  boxes,
  imageWidth,
  imageHeight,
  stage = false,
}: {
  photoUrl: string;
  petName: string;
  boxes: readonly RedactionBox[];
  imageWidth: number;
  imageHeight: number;
  /** On the desktop stage: larger, tilted like a card set on a table. */
  stage?: boolean;
}) {
  const covered = boxes.filter((box) => box.enabled);
  const note = coveredLine([...new Set(covered.map((box) => box.label))]);
  const placed = imageWidth > 0 && imageHeight > 0;

  return (
    <figure
      className={cn(
        "relative rounded-[24px] bg-paper-deep",
        stage
          ? "-rotate-2 p-6 shadow-[0_40px_80px_-40px_rgb(43_40_64/0.5)]"
          : "p-4",
      )}
    >
      {/* Tight around the photo, so the boxes' percentages line up. */}
      <div
        className={cn(
          "relative overflow-hidden rounded-[12px] shadow-[0_12px_24px_-14px_rgb(43_40_64/0.45)]",
          !stage && "-rotate-1",
        )}
      >
        {/* A local photo; there's nothing for the image optimizer to do. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl}
          alt={`${petName}'s card, as it was read`}
          className="block h-auto w-full"
        />
        {placed &&
          covered.map((box) => (
            <span
              key={box.id}
              aria-hidden
              className="absolute rounded-md bg-black"
              style={{
                left: `${(box.x / imageWidth) * 100}%`,
                top: `${(box.y / imageHeight) * 100}%`,
                width: `${(box.width / imageWidth) * 100}%`,
                height: `${(box.height / imageHeight) * 100}%`,
              }}
            />
          ))}
      </div>
      {note && (
        <figcaption
          className={cn(
            "absolute flex items-center gap-1.5 rounded-full bg-snow px-3 py-1.5 font-extrabold text-ink shadow-[0_6px_16px_-8px_rgb(43_40_64/0.4)]",
            stage ? "top-3 left-3 text-[14px]" : "top-2 left-2 text-[13px]",
          )}
        >
          <ShieldCheck aria-hidden className="size-4 shrink-0" />
          {note}
        </figcaption>
      )}
    </figure>
  );
}
