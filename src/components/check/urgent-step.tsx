"use client";

import { Button } from "@/components/ui/button";

export interface UrgentQuestion {
  code: string;
  question: string;
}

/** The ticked signs, "none", or null before the owner answers. */
export type UrgentAnswer = string[] | "none" | null;

/**
 * The red-flag questions, asked first so an emergency never waits for a
 * video. Any ticked sign sends the owner straight to "Go to a vet now".
 */
export function UrgentStep({
  name,
  questions,
  value,
  onChange,
  onContinue,
}: {
  name: string;
  questions: readonly UrgentQuestion[];
  value: UrgentAnswer;
  onChange: (value: UrgentAnswer) => void;
  onContinue: () => void;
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
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (value !== null) onContinue();
      }}
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-lg">
          Is any of this happening to {name} right now? Tick all that apply.
        </legend>
        {questions.map((item) => (
          <label key={item.code} className="flex gap-3 text-lg">
            <input
              type="checkbox"
              checked={ticked.includes(item.code)}
              onChange={(event) => toggle(item.code, event.target.checked)}
              className="mt-1 size-6 shrink-0 accent-ube"
            />
            {item.question}
          </label>
        ))}
        <label className="flex gap-3 text-lg font-extrabold">
          <input
            type="checkbox"
            checked={value === "none"}
            onChange={(event) => onChange(event.target.checked ? "none" : null)}
            className="mt-1 size-6 shrink-0 accent-ube"
          />
          None of these
        </label>
      </fieldset>
      <Button type="submit" size="lg" disabled={value === null}>
        Continue
      </Button>
    </form>
  );
}
