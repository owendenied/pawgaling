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
 * Each sign is a neutral option card on its native checkbox: a ticked
 * card turns ube like any other answer, never gumamela, because the
 * emergency colour belongs to the emergency screen alone.
 *
 * Pass `formId` when the Continue button lives elsewhere (the flow
 * shell's footer, with `form={formId}`); without it the step draws its
 * own button below the list.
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
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (value !== null) onContinue();
      }}
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 type-body">
          Is any of this happening to {name} right now? Tick all that apply.
        </legend>
        {questions.map((item) => (
          <OptionCard
            key={item.code}
            name="urgent"
            value={item.code}
            checked={ticked.includes(item.code)}
            onChange={(on) => toggle(item.code, on)}
            label={item.question}
          />
        ))}
        <OptionCard
          name="urgent"
          value="none"
          checked={value === "none"}
          onChange={(on) => onChange(on ? "none" : null)}
          label="None of these"
          className="mt-2"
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
