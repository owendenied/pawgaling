"use client";

import { use, useEffect, useState } from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { LiveRoom, RoomContext } from "@/components/avatar/live-room";
import { LoadingTips } from "@/components/design/loading-tips";
import { PawLoader } from "@/components/design/paw-loader";
import { Tick } from "@/components/ui/option-card";
import { skyAt } from "@/lib/format/time-of-day";
import { cn } from "@/lib/utils";

// The demo walks through the steps a real check streams back.
const STEP_MS = 900;

/**
 * The pet being looked over, drawn without the 3D room. While the room
 * draws the pet, this one is a still picture, so the page never runs two
 * 3D pets.
 */
function ExaminedPet({ petState }: { petState: PetStateInput }) {
  const { drawsPet } = use(RoomContext);
  return (
    <LivePetAvatar
      stage={!drawsPet}
      {...petState}
      examining
      className="w-full max-w-60 md:max-w-72"
    />
  );
}

/**
 * While the check runs: the pet is examined in the clinic corner (in 3D
 * where the browser can), the steps tick off with the paw loader on the
 * one in progress, and a product tip (never care advice) changes every
 * four seconds.
 */
export function WaitingStep({
  petState,
  steps,
  current: reported,
  onDone,
}: {
  petState: PetStateInput;
  steps: readonly string[];
  /**
   * The step in progress, as a real run reports it. Without it the steps
   * tick off on a timer, as in the demo.
   */
  current?: number;
  /** Called when the timed steps have all ticked off. */
  onDone?: () => void;
}) {
  const [timed, setTimed] = useState(0);
  const current = reported ?? timed;
  // The room's light follows the time in Manila when the step opens.
  const [sky] = useState(() => skyAt(new Date()));

  useEffect(() => {
    if (reported !== undefined) return;
    if (timed >= steps.length) {
      onDone?.();
      return;
    }
    const timer = window.setTimeout(() => setTimed(timed + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [reported, timed, steps.length, onDone]);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex aspect-[6/5] w-full max-w-sm items-center justify-center overflow-hidden rounded-stage">
        <LiveRoom room="clinic-corner" sky={sky} {...petState} examining>
          <ExaminedPet petState={petState} />
        </LiveRoom>
      </div>
      <ol className="flex w-full flex-col gap-1 rounded-card border-2 border-line bg-snow p-2">
        {steps.map((step, index) => (
          <li
            key={step}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-2xl px-3",
              index === current && "bg-cloud",
            )}
          >
            <span aria-hidden className="flex w-10 shrink-0 justify-center">
              {index < current ? (
                <span className="flex size-7 items-center justify-center rounded-full bg-calamansi text-ink">
                  <Tick className="size-4 animate-pop-in reduce-motion:animate-fade-in" />
                </span>
              ) : index === current ? (
                // The live region below says what's happening; the beans
                // are only the picture of it, so they're hidden here.
                <PawLoader label="" />
              ) : (
                <span className="size-7 rounded-full border-2 border-input bg-snow" />
              )}
            </span>
            <span
              className={cn(
                "type-option",
                index > current ? "text-muted" : "text-ink",
              )}
            >
              {step}
            </span>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        {steps[current] ?? "Done"}
      </p>
      <LoadingTips className="max-w-none" />
    </div>
  );
}
