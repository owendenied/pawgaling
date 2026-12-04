"use client";

import { Check } from "lucide-react";

import { useLambing } from "@/components/lambing/look-context";
import { cn } from "@/lib/utils";

import { CHIP, CHIP_IDLE, LAMBING_CHIP } from "./chip";

interface ChoicePillsProps<T extends string | number> {
  legend: string;
  /** Groups the radios; unique on the page. */
  name: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  /**
   * The label on the same line as the chips (wrapping under it when
   * there's no room), and a tick on the picked chip. For short questions
   * asked side by side, like the daily check.
   */
  inline?: boolean;
  /**
   * The new look only: two options as one segmented control, the picked
   * one on a white tile, for an either-or like "I know it" or "Not sure".
   */
  segmented?: boolean;
}

/**
 * Pick one of a few options, shown as round chips (./chip.ts). Native
 * radio inputs underneath give arrow-key navigation and screen reader
 * support for free.
 */
export function ChoicePills<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
  inline = false,
  segmented = false,
}: ChoicePillsProps<T>) {
  const lambing = useLambing() !== null;
  if (lambing && !inline) {
    return (
      <fieldset>
        <legend className="mb-2.5 text-[15px] font-extrabold text-ink">
          {legend}
        </legend>
        <div
          className={
            segmented
              ? "flex gap-1 rounded-2xl bg-paper p-1"
              : "flex flex-wrap gap-2"
          }
        >
          {options.map((option) => (
            <label
              key={option.value}
              className={cn("cursor-pointer", segmented && "flex-1")}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              {segmented ? (
                <span className="flex h-10 items-center justify-center rounded-xl px-3 font-heading text-[15px] font-semibold text-muted transition-colors duration-150 peer-checked:bg-snow peer-checked:text-ink peer-checked:shadow-[0_2px_6px_-2px_rgb(43_40_64/0.25)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid hover:text-ink">
                  {option.label}
                </span>
              ) : (
                <span className={LAMBING_CHIP}>
                  <Check aria-hidden className="size-4" strokeWidth={3} />
                  {option.label}
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <fieldset
      className={cn(
        inline && "flex flex-wrap items-center justify-between gap-x-3 gap-y-2",
      )}
    >
      {/* A legend can't sit in a row, so the inline one is read out from
          the legend and shown by a span. */}
      <legend className={inline ? "sr-only" : "mb-2.5 font-extrabold"}>
        {legend}
      </legend>
      {inline && (
        <span aria-hidden className="min-w-16 text-[15px] font-extrabold">
          {legend}
        </span>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="group cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                CHIP,
                CHIP_IDLE,
                "peer-checked:border-ube peer-checked:bg-ube-tint peer-checked:text-ube-ink peer-checked:[--edge:var(--color-ube)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
              )}
            >
              {inline && value === option.value && (
                <Check aria-hidden className="-ml-0.5 size-4 stroke-[2.6]" />
              )}
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
