"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { recordBreathCount } from "@/app/(app)/records/breaths/actions";
import {
  BREATH_COUNT_SECONDS,
  breathsPerMinute,
} from "@/lib/measurements/breaths";
import { breathRuleFor } from "@/lib/safety/measurements";
import type { Species } from "@/lib/types/common";
import type { BreathContext, MeasurementRule } from "@/lib/types/measurements";

export const CONTEXTS = [
  { value: "asleep", label: "Asleep" },
  { value: "resting", label: "Resting" },
  { value: "awake", label: "Awake" },
] as const;

export const WHILE: Record<BreathContext, string> = {
  asleep: "while asleep",
  resting: "while resting",
  awake: "while awake",
};

export type BreathStep = "safety" | "context" | "count" | "result";

/**
 * The count's state, shared by both looks: the step, what the pet is
 * doing, the taps and the 30-second countdown, and saving the result.
 * An owner's count is saved; the demo's isn't.
 *
 * @param petId - The pet the count is for.
 * @param saving - True for a signed-in owner, whose counts are saved.
 * @returns The state, plus `tap` (one breath in) and `restart`.
 */
export function useBreathCount({
  petId,
  saving,
}: {
  petId: string;
  saving: boolean;
}) {
  const [step, setStep] = useState<BreathStep>("safety");
  const [context, setContext] = useState<BreathContext | null>(null);
  const [taps, setTaps] = useState(0);
  const [left, setLeft] = useState(BREATH_COUNT_SECONDS);
  const [result, setResult] = useState<number | null>(null);
  const [saved, setSaved] = useState<"no" | "yes" | "failed">("no");
  const [pending, startTransition] = useTransition();
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const tapsRef = useRef(0);

  // The countdown: it starts with the first tap, so the owner can settle
  // in first, and ends on its own after 30 seconds.
  useEffect(() => {
    if (step !== "count" || startedAt === null) return;
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const remaining = Math.max(0, BREATH_COUNT_SECONDS - elapsed);
      setLeft(Math.ceil(remaining));
      if (remaining > 0) return;
      window.clearInterval(timer);
      const perMinute = breathsPerMinute(tapsRef.current);
      setResult(perMinute);
      setStep("result");
      if (saving && context && perMinute >= 4 && perMinute <= 150) {
        startTransition(async () => {
          const outcome = await recordBreathCount({
            petId,
            context,
            perMinute,
          });
          setSaved("ok" in outcome ? "yes" : "failed");
        });
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [step, startedAt, context, petId, saving]);

  function tap() {
    if (startedAt === null) setStartedAt(Date.now());
    tapsRef.current += 1;
    setTaps(tapsRef.current);
  }

  function restart() {
    setStartedAt(null);
    tapsRef.current = 0;
    setTaps(0);
    setLeft(BREATH_COUNT_SECONDS);
    setResult(null);
    setSaved("no");
    setStep("context");
  }

  return {
    step,
    setStep,
    context,
    setContext,
    taps,
    left,
    result,
    saved,
    pending,
    startedAt,
    tap,
    restart,
  };
}

export type BreathCount = ReturnType<typeof useBreathCount>;

/**
 * What a finished count means: the cited rule it crosses (if any),
 * whether counts like it are compared at all, and whether the count
 * itself came out wrong.
 *
 * @returns `rule` (null under every line), `comparable` and `tooFew`.
 */
export function readCount(
  { result, context }: { result: number | null; context: BreathContext | null },
  {
    rules,
    species,
    ageMonths,
  }: {
    rules: readonly MeasurementRule[];
    species: Species;
    ageMonths: number;
  },
) {
  const rule =
    result !== null && context
      ? breathRuleFor(rules, { species, ageMonths, context, perMinute: result })
      : null;
  const comparable = rules.some(
    (item) =>
      item.kind === "breaths_per_min" &&
      (item.species === null || item.species === species) &&
      ageMonths >= item.minAgeMonths &&
      item.context === context,
  );
  const tooFew = result !== null && (result < 4 || result > 150);
  return { rule, comparable, tooFew };
}

/**
 * Whether the count was kept, in a few words.
 *
 * @returns The line, or null while there's nothing to say.
 */
export function savedLine({
  saving,
  pending,
  saved,
}: {
  saving: boolean;
  pending: boolean;
  saved: BreathCount["saved"];
}): string | null {
  if (!saving) return "In the demo, counts aren't saved.";
  if (pending) return "Saving…";
  if (saved === "yes") return "Saved.";
  if (saved === "failed")
    return "We couldn't save the count. Check your connection.";
  return null;
}
