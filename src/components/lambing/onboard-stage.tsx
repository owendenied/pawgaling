"use client";

import { Camera } from "lucide-react";

import { cn } from "@/lib/utils";

import { FlowStage } from "./flow-stage";

// Fredoka 700 sets about 0.54em per letter, as on the pet's portrait: a
// long name shrinks instead of running off the paper.
const NAME_FILL = 170;
// Ghost words for the empty field, so the stage is never blank.
const GHOST = "Your pet";

const FLOOR =
  "absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(74_48_24/0.24),transparent)] opacity-55";
const SPOT =
  "absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_255_255/0.95),transparent)]";

/**
 * Onboarding's stage, before there's a pet to show: the name being typed,
 * set huge in ink over the spot where the pet will stand, with a caret
 * while it's typed. The photo step stands a frame on that spot, holding
 * the photo once one is chosen. Phones show it only on the name step,
 * above the question; the other steps keep their column for the
 * question. Decoration only: the field and the photo carry the meaning.
 */
export function OnboardStage({
  name,
  typing = false,
  frame,
}: {
  name: string;
  /** The name step: draw the caret, and show the stage on phones too. */
  typing?: boolean;
  /** The photo step: a frame on the spot, with the photo when there's one. */
  frame?: { photoUrl: string | null };
}) {
  return (
    <>
      {typing && (
        <div
          aria-hidden
          className="@container relative -mx-5 -mt-1 mb-2 h-[170px] overflow-hidden [--mast-max:84px] lg:hidden"
        >
          <Mast name={name} typing className="top-[34px]" />
          <span className={cn(SPOT, "top-[118px] h-10 w-60 opacity-100")} />
          <span className={cn(FLOOR, "top-[128px] h-[22px] w-50")} />
        </div>
      )}
      <FlowStage inline={false}>
        <div
          aria-hidden
          className="@container absolute inset-0 [--mast-max:min(21cqw,230px)]"
        >
          <Mast name={name} typing={typing} className="top-[27.8%]" />
          <span
            className={cn(SPOT, "top-[67.8%] h-[110px] w-[min(65cqw,620px)]")}
          />
          <span
            className={cn(FLOOR, "top-[72.2%] h-10 w-[min(46cqw,440px)]")}
          />
          {frame && (
            <div className="absolute top-[36.7%] left-1/2 h-[320px] w-[280px] -translate-x-1/2 -rotate-3">
              <div className="grid size-full animate-fade-up place-items-center rounded-3xl bg-snow text-paper-faint shadow-[0_30px_60px_-30px_rgb(43_40_64/0.45)] reduce-motion:animate-fade-in">
                {frame.photoUrl ? (
                  // The owner's own photo, as a local preview: there's
                  // nothing for the image optimizer to do with a blob URL.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={frame.photoUrl}
                    src={frame.photoUrl}
                    alt=""
                    className="absolute inset-3 size-[calc(100%-1.5rem)] animate-fade-in rounded-2xl object-cover"
                  />
                ) : (
                  <Camera className="size-14" strokeWidth={1.75} />
                )}
              </div>
            </div>
          )}
        </div>
      </FlowStage>
    </>
  );
}

/** The name in ink, or ghost words while the field is empty. */
function Mast({
  name,
  typing,
  className,
}: {
  name: string;
  typing: boolean;
  className?: string;
}) {
  const words = name.trim();
  const letters = Math.max((words || GHOST).length, 1);
  return (
    <p
      className={cn(
        "absolute inset-x-0 text-center font-heading leading-[0.8] font-bold tracking-[-0.025em] whitespace-nowrap text-ink select-none",
        className,
      )}
      style={{ fontSize: `min(var(--mast-max), ${NAME_FILL / letters}cqw)` }}
    >
      {words ? (
        <>
          {words}
          {typing && <Caret />}
        </>
      ) : (
        <>
          {typing && <Caret />}
          <span className="text-paper-deep">{GHOST}</span>
        </>
      )}
    </p>
  );
}

/** A text caret in ube, blinking like the field's own. */
function Caret() {
  return (
    <span className="ml-[0.04em] inline-block h-[0.78em] w-[0.07em] animate-caret rounded-[3px] bg-ube align-[-0.02em] reduce-motion:animate-none" />
  );
}
