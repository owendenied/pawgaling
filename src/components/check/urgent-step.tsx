"use client";

import { Siren } from "lucide-react";

import { useLambing } from "@/components/lambing/look-context";
import { Button } from "@/components/ui/button";
import { OptionCard } from "@/components/ui/option-card";
import { cn } from "@/lib/utils";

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
 * One column, so the signs scan top to bottom on every screen. A ticked
 * sign turns a calm gumamela tint (never the brand's ube, which reads as
 * a good answer), and a line under the list says what happens next. The
 * number beside each sign is its keyboard shortcut, shown only where
 * there's a keyboard to use it.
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
  const lambing = useLambing() !== null;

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
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 type-body">
          Is any of this happening to {name} right now? Tick all that apply.
        </legend>

        {questions.map((item, index) => (
          <OptionCard
            key={item.code}
            name="urgent"
            value={item.code}
            tone="alert"
            checked={ticked.includes(item.code)}
            onChange={(on) => toggle(item.code, on)}
            label={item.question}
            {...(lambing
              ? {
                  // The new look: the key hint ends the row.
                  end: (
                    <span
                      aria-hidden
                      className="hidden size-[26px] shrink-0 items-center justify-center rounded-lg text-[13px] font-extrabold text-paper-muted tabular-nums shadow-[inset_0_0_0_2px_var(--color-paper-line)] pointer-fine:flex"
                    >
                      {index + 1}
                    </span>
                  ),
                }
              : {
                  media: (
                    <span className="hidden size-7 items-center justify-center rounded-lg border-2 border-line bg-snow text-[13px] font-extrabold text-muted tabular-nums pointer-fine:flex">
                      {index + 1}
                    </span>
                  ),
                })}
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

      {ticked.length > 0 && (
        <p
          aria-live="polite"
          className={
            lambing
              ? "flex items-start gap-2.5 rounded-2xl bg-gumamela-tint px-3.5 py-3 leading-[1.4] font-extrabold text-ink"
              : "flex items-start gap-2.5 rounded-2xl bg-gumamela-tint px-4 py-3 font-semibold text-ink"
          }
        >
          <Siren
            aria-hidden
            className={cn(
              "mt-0.5 size-5 shrink-0",
              lambing && "text-gumamela-edge",
            )}
          />
          This needs a vet now. Continue to see what to do.
        </p>
      )}

      {!formId && (
        <Button type="submit" size="lg" disabled={value === null}>
          Continue
        </Button>
      )}
    </form>
  );
}
