interface ChoicePillsProps<T extends string | number> {
  legend: string;
  /** Groups the radios; unique on the page. */
  name: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}

/**
 * Pick one of a few options, shown as chunky pills. Native radio inputs
 * underneath give arrow-key navigation and screen reader support for free.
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
      <legend className="mb-2 font-extrabold">{legend}</legend>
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
            <span className="inline-flex h-11 items-center rounded-xl border-2 border-border bg-card px-4 font-extrabold text-ink shadow-[0_4px_0_var(--color-border)] group-active:translate-y-1 group-active:shadow-none peer-checked:border-ube peer-checked:bg-secondary peer-checked:text-ube-press peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
