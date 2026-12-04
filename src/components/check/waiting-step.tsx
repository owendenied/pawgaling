"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { LiveRoom, RoomPet } from "@/components/avatar/live-room";
import { LoadingTips } from "@/components/design/loading-tips";
import { PawLoader } from "@/components/design/paw-loader";
import { useLambing } from "@/components/lambing/look-context";
import { PetPortrait } from "@/components/lambing/pet-portrait";
import { useWide } from "@/components/lambing/use-wide";
import { Tick } from "@/components/ui/option-card";
import { coatInk } from "@/lib/design/coat-ink";
import { skyAt } from "@/lib/format/time-of-day";
import { cn } from "@/lib/utils";

// The demo walks through the steps a real check streams back.
const STEP_MS = 900;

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
  const lambing = useLambing() !== null;
  const wide = useWide();

  useEffect(() => {
    if (reported !== undefined) return;
    if (timed >= steps.length) {
      onDone?.();
      return;
    }
    const timer = window.setTimeout(() => setTimed(timed + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [reported, timed, steps.length, onDone]);

  if (lambing)
    return (
      <>
        {/* Phones: the pet in the exam ring above the question (desktop
            has it on the stage). Drawn once, so not on desktop at all. */}
        {!wide && (
          <div className="order-first -mx-5">
            <PetPortrait
              {...petState}
              nameInk={coatInk(petState.pet.traits.coatPrimary)}
              heading={false}
              ring
            />
          </div>
        )}
        <ol className="-mt-1.5 grid gap-1.5">
          {steps.map((step, index) => (
            <li
              key={step}
              className={cn(
                "flex min-h-[50px] items-center gap-3 rounded-2xl px-3 text-[16px] font-extrabold",
                index === current && "bg-paper text-ink",
                index < current && "text-ink",
                index > current && "text-muted",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full",
                  index < current && "bg-ube text-white",
                  index === current && "text-ube",
                  index > current &&
                    "shadow-[inset_0_0_0_2px_var(--color-paper-line)]",
                )}
              >
                {index < current ? (
                  <Tick className="size-4 animate-pop-in reduce-motion:animate-fade-in" />
                ) : index === current ? (
                  <LoaderCircle
                    className="size-[22px] animate-spin reduce-motion:animate-none"
                    strokeWidth={2.4}
                  />
                ) : null}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="sr-only">
          {steps[current] ?? "Done"}
        </p>
      </>
    );

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex aspect-[6/5] w-full max-w-sm items-center justify-center overflow-hidden rounded-stage">
        <LiveRoom room="clinic-corner" sky={sky} {...petState} examining>
          <RoomPet
            {...petState}
            examining
            className="w-full max-w-60 md:max-w-72"
          />
        </LiveRoom>
      </div>
      <ol className="flex w-full flex-col gap-1 surface p-2">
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
