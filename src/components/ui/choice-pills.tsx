import { cn } from "@/lib/utils";

import { CHIP, CHIP_IDLE } from "./chip";

interface ChoicePillsProps<T extends string | number> {
  legend: string;
  /** Groups the radios; unique on the page. */
  name: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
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
}: ChoicePillsProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2.5 font-extrabold">{legend}</legend>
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
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
