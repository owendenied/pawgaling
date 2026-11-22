"use client";

import { Button } from "@/components/ui/button";
import { OptionCard } from "@/components/ui/option-card";

export interface UrgentQuestion {
  code: string;
  question: string;
}

/** The ticked signs, "none", or null before the owner answers. */
export type UrgentAnswer = string[] | "none" | null;

/**
 * The red-flag questions, asked first so an emergency never waits for a
 * video. Any ticked sign sends the owner straight to "Go to a vet now".
 *
 * Styled in Duolingo's crisp lesson multiple-choice pattern: a clean bordered
 * prompt callout above a scannable 2-column grid of tactile cards with
 * numbered keycap badges, and a clear full-width "None of these" option.
 */
export function UrgentStep({
  name,
  questions,
  value,
  onChange,
  onContinue,
  formId,
}: {
  name: string;
  questions: readonly UrgentQuestion[];
  value: UrgentAnswer;
  onChange: (value: UrgentAnswer) => void;
  onContinue: () => void;
  formId?: string;
}) {
  const ticked = Array.isArray(value) ? value : [];

  function toggle(code: string, on: boolean) {
    const next = on
      ? [...ticked, code]
      : ticked.filter((item) => item !== code);
    onChange(next.length > 0 ? next : null);
  }

  return (
    <form
      id={formId}
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (value !== null) onContinue();
      }}
    >
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 w-full rounded-2xl border-2 border-line bg-cloud px-4 py-3 text-[15px] font-bold text-ink-soft">
          Is any of this happening to <span className="text-ink">{name}</span>{" "}
          right now? Tick all that apply.
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          {questions.map((item, idx) => (
            <OptionCard
              key={item.code}
              name="urgent"
              value={item.code}
              checked={ticked.includes(item.code)}
              onChange={(on) => toggle(item.code, on)}
              label={item.question}
              media={
                <span className="flex size-7 items-center justify-center rounded-lg border-2 border-line bg-snow text-xs font-extrabold text-muted tabular-nums">
                  {idx + 1}
                </span>
              }
            />
          ))}
        </div>

        <OptionCard
          name="urgent"
          value="none"
          checked={value === "none"}
          onChange={(on) => onChange(on ? "none" : null)}
          label="None of these"
          description={`${name} isn't showing any of the urgent signs above`}
          className="mt-1"
        />
      </fieldset>
      {!formId && (
        <Button type="submit" size="lg" disabled={value === null}>
          Continue
        </Button>
      )}
    </form>
  );
}
