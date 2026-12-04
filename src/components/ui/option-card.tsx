import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface OptionCardProps {
  /** "checkbox" for pick-any lists, "radio" for pick-one. */
  type?: "checkbox" | "radio";
  name: string;
  value?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The answer, in Nunito 700 17. */
  label: ReactNode;
  /** An optional second line under the label. */
  description?: ReactNode;
  /** An optional picture before the label, such as a drawn face. */
  media?: ReactNode;
  disabled?: boolean;
  /**
   * "alert" for a sign that means emergency: picked, it turns a calm
   * gumamela tint (ink text) instead of the brand's ube, which would read
   * as a good answer.
   */
  tone?: "brand" | "alert";
  /**
   * "tile": a tall card with the picture big above the label and the box
   * in the corner, for a pick between a few pictured things (dog or cat).
   */
  layout?: "row" | "tile";
  className?: string;
}

/**
 * A full-width answer card: a 2px border on a 4px solid edge that presses
 * down. Picked, it turns ube-tint with an ube border and edge, ube-ink
 * text and a filled, ticked box, so the state never rests on colour
 * alone. Under it is a native checkbox or radio, so Space, arrow keys,
 * labels and form semantics all work as usual.
 */
export function OptionCard({
  type = "checkbox",
  name,
  value,
  checked,
  onChange,
  label,
  description,
  media,
  disabled = false,
  tone = "brand",
  layout = "row",
  className,
}: OptionCardProps) {
  const tile = layout === "tile";
  return (
    <label
      className={cn(
        "group/option relative block cursor-pointer has-disabled:cursor-not-allowed",
        className,
      )}
    >
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        // Invisible but covering the whole card, so a tap or click anywhere
        // lands on the real input (and test tools can check it directly).
        className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
      />
      <span
        className={cn(
          "flex edge rounded-2xl border-2 border-line bg-snow text-ink [--edge:var(--color-line-edge)]",
          tile
            ? "relative min-h-40 flex-col items-center justify-center gap-3 px-4 pt-6 pb-5 text-center"
            : "min-h-14 items-center gap-3.5 px-4 py-3",
          tone === "alert"
            ? "peer-checked:border-gumamela peer-checked:bg-gumamela-tint peer-checked:[--edge:var(--color-gumamela-edge)]"
            : "peer-checked:border-ube peer-checked:bg-ube-tint peer-checked:text-ube-ink peer-checked:[--edge:var(--color-ube)]",
          "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
          // The input lies on top of the card, so the edge's own :active
          // never fires; the card sinks when the input is pressed instead.
          "peer-active:translate-y-(--depth) peer-active:[box-shadow:0_0_0_var(--edge)]",
          "peer-disabled:border-line peer-disabled:bg-cloud peer-disabled:text-muted peer-disabled:[--edge:transparent]",
        )}
      >
        {media && (
          <span
            aria-hidden
            className={cn(
              "shrink-0",
              tile &&
                "transition-transform duration-200 ease-out-strong group-has-checked/option:scale-110 reduce-motion:transition-none",
            )}
          >
            {media}
          </span>
        )}
        <span className={cn("min-w-0", !tile && "flex-1")}>
          <span className={cn("block", tile ? "type-section" : "type-option")}>
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block text-[15px] font-medium text-ink-soft">
              {description}
            </span>
          )}
        </span>
        <span className={cn(tile && "absolute top-3 right-3")}>
          <OptionBox type={type} checked={checked} tone={tone} />
        </span>
      </span>
    </label>
  );
}

/** The visible box: an outlined square (or circle), filled ube with a tick. */
function OptionBox({
  type,
  checked,
  tone,
}: {
  type: "checkbox" | "radio";
  checked: boolean;
  tone: "brand" | "alert";
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center border-2",
        type === "radio" ? "rounded-full" : "rounded-lg",
        !checked
          ? "border-input bg-snow"
          : tone === "alert"
            ? "border-gumamela bg-gumamela text-white"
            : "border-ube bg-ube text-white",
      )}
    >
      {checked && (
        <Tick className="size-[18px] animate-pop-in reduce-motion:animate-fade-in" />
      )}
    </span>
  );
}

/** A bold tick, drawn in the current text colour. */
export function Tick({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Option cards stacked with room between them. */
export function OptionList({
  legend,
  hideLegend = false,
  children,
}: {
  legend: ReactNode;
  hideLegend?: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className={cn("mb-3 font-extrabold", hideLegend && "sr-only")}>
        {legend}
      </legend>
      <div className="flex flex-col gap-3">{children}</div>
    </fieldset>
  );
}
