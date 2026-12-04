"use client";

import { useState, useTransition } from "react";

import { saveDailyCheck } from "@/app/(app)/home/actions";
import { useLambing } from "@/components/lambing/look-context";
import { PANEL_SECTION } from "@/components/lambing/panel";
import { ChoicePills } from "@/components/ui/choice-pills";
import type { DailyCheck as Answers } from "@/lib/types/measurements";
import { cn } from "@/lib/utils";

import { useTodayCheck } from "./today-check";

const ENERGY = [
  { value: "normal", label: "Normal" },
  { value: "lower", label: "Lower" },
  { value: "very_low", label: "Very low" },
] as const;

const EATING = [
  { value: "normal", label: "Normal" },
  { value: "less", label: "Less" },
  { value: "not_eating", label: "Not eating" },
] as const;

/**
 * Home's daily check: "How's {name} today?" in two taps, energy and
 * eating, with the check-in's options. Once both are in, the pet in the
 * room shows them, and an owner's answers are saved for today (answering
 * again changes them). Anything other than normal points to a symptom
 * check and the vet, in plain words; two taps never become an urgency.
 * The demo keeps the answers on the page only.
 */
export function DailyCheck({
  petId,
  name,
  saving,
}: {
  petId: string;
  name: string;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
}) {
  const { today, setToday } = useTodayCheck();
  const [answers, setAnswers] = useState<Partial<Answers>>(today ?? {});
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // The new look asks on the panel itself: no card, label and chips on
  // one line.
  const lambing = useLambing() !== null;

  function pick(changes: Partial<Answers>) {
    const next = { ...answers, ...changes };
    setAnswers(next);
    setProblem(null);
    if (!next.energy || !next.eating) return;
    const complete = { energy: next.energy, eating: next.eating };
    setToday(complete);
    if (!saving) return;
    startTransition(async () => {
      const result = await saveDailyCheck({ petId, answers: complete });
      if ("error" in result) setProblem(result.error);
    });
  }

  const complete = answers.energy && answers.eating;
  const allNormal = answers.energy === "normal" && answers.eating === "normal";

  return (
    <section
      aria-labelledby="daily-check"
      className={cn(!lambing && "surface p-5")}
    >
      <h2
        id="daily-check"
        className={lambing ? PANEL_SECTION : "type-section text-ink"}
      >
        How&apos;s {name} today?
      </h2>
      <div
        className={cn("flex flex-col", lambing ? "mt-4 gap-2.5" : "mt-4 gap-4")}
      >
        <ChoicePills
          legend="Energy"
          name="daily-energy"
          options={ENERGY}
          value={answers.energy ?? null}
          onChange={(energy) => pick({ energy })}
          inline={lambing}
        />
        <ChoicePills
          legend="Eating"
          name="daily-eating"
          options={EATING}
          value={answers.eating ?? null}
          onChange={(eating) => pick({ eating })}
          inline={lambing}
        />
      </div>

      <div
        aria-live="polite"
        className={cn("empty:hidden", lambing ? "mt-3" : "mt-4")}
      >
        {problem ? (
          <p role="alert" className="font-semibold text-ink">
            {problem}
          </p>
        ) : complete && !allNormal ? (
          // The card above already holds "Start a check", Home's one main
          // action, so this points to it rather than repeating it.
          <p className="type-body">
            Keep an eye on {name} today. If it goes on, if anything else seems
            off, or if you&apos;re worried, start a check or see your vet.
          </p>
        ) : complete ? (
          <p
            className={
              lambing
                ? "text-[13px] font-bold text-paper-muted"
                : "type-body text-muted"
            }
          >
            {pending
              ? "Saving…"
              : saving
                ? lambing
                  ? `Saved to ${name}'s story. Tap again to change it.`
                  : "Saved for today."
                : "In the demo, today's answers stay on this page."}
          </p>
        ) : null}
      </div>
    </section>
  );
}
