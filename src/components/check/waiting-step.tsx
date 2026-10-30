"use client";

import { Circle, CircleCheck, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";

// The demo walks through the steps a real check streams back.
const STEP_MS = 900;

/** While the check runs: the avatar is examined and the steps tick off. */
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
    <div className="flex flex-col gap-6">
      <LivePetAvatar {...petState} examining className="mx-auto max-w-sm" />
      <ol className="flex flex-col gap-3 text-lg">
        {steps.map((step, index) => (
          <li key={step} className="flex items-center gap-3">
            {index < current ? (
              <CircleCheck aria-hidden className="size-6 shrink-0 text-ube" />
            ) : index === current ? (
              <LoaderCircle
                aria-hidden
                className="size-6 shrink-0 text-ube motion-safe:animate-spin"
              />
            ) : (
              <Circle aria-hidden className="size-6 shrink-0 text-input" />
            )}
            <span
              className={index > current ? "text-muted-foreground" : undefined}
            >
              {step}
            </span>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        {steps[current] ?? "Done"}
      </p>
    </div>
  );
}
