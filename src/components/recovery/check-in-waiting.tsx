"use client";

import { useEffect, useState } from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { LoadingTips } from "@/components/design/loading-tips";
import { PawLoader } from "@/components/design/paw-loader";
import { Tick } from "@/components/ui/option-card";
import { cn } from "@/lib/utils";

// The demo walks through the steps a real check-in streams back.
const STEP_MS = 900;

/**
 * While the check-in is saved and compared: the pet being examined, the
 * steps ticking off with the paw loader on the one in progress, and a
 * product tip that changes every four seconds. Tips are about the app,
 * never about care.
 */
export function CheckInWaiting({
  petState,
  steps,
  current: reported,
  onDone,
}: {
  petState: PetStateInput;
  steps: readonly string[];
  /** The step in progress, as a real run reports it; a timer otherwise. */
  current?: number;
  /** Called when the timed steps have all ticked off. */
  onDone?: () => void;
}) {
  const [timed, setTimed] = useState(0);
  const current = reported ?? timed;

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
      <LivePetAvatar
        {...petState}
        stage
        examining
        className="w-full max-w-60"
      />
      <ol className="flex w-full max-w-md flex-col gap-3">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex min-h-11 items-center gap-3 text-[17px] font-bold"
          >
            <span className="flex w-12 shrink-0 justify-center">
              {index < current ? (
                <span className="flex size-8 animate-pop-in items-center justify-center rounded-full bg-calamansi text-ink reduce-motion:animate-fade-in">
                  <Tick className="size-5" />
                </span>
              ) : index === current ? (
                <PawLoader label={step} />
              ) : (
                <span
                  aria-hidden
                  className="size-8 rounded-full border-2 border-line bg-cloud"
                />
              )}
            </span>
            <span className={cn(index > current ? "text-muted" : "text-ink")}>
              {step}
            </span>
          </li>
        ))}
      </ol>
      {/* The paw loader announces the step in progress. */}
      <LoadingTips />
    </div>
  );
}
