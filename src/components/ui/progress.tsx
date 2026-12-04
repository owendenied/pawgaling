import { cn } from "@/lib/utils";

interface ProgressProps {
  /** Steps or units done. */
  value: number;
  max: number;
  /** What the bar measures, for screen readers. */
  label: string;
  /** Read out instead of the numbers, such as "Step 2 of 5". */
  valueText?: string;
  /** "lg" is the flow shell's 16px bar; "sm" the 10px bar on rows. */
  size?: "lg" | "sm";
  /** The fill's colour family. */
  tone?: "ube" | "calamansi" | "mango";
  /**
   * Show a sliver at zero, so a flow's first step already reads as begun.
   * Only for flow steps: on a count like "0 of 1 given" it would lie.
   */
  startSliver?: boolean;
  /** The light stripe along the fill; the new look draws the bar flat. */
  shine?: boolean;
  className?: string;
}

const FILL = {
  ube: "bg-ube",
  calamansi: "bg-calamansi",
  mango: "bg-mango",
} as const;

/**
 * A thick, round progress bar with a light stripe along the top of its
 * fill. The fill slides with translateX inside a clipped track (never
 * `width`, so there's no layout work); with reduced motion it jumps.
 */
export function Progress({
  value,
  max,
  label,
  valueText,
  size = "lg",
  tone = "ube",
  startSliver = false,
  shine = true,
  className,
}: ProgressProps) {
  const floor = startSliver && value === 0 ? 0.04 : 0;
  const share = max > 0 ? Math.min(Math.max(value / max, floor), 1) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      className={cn(
        "relative w-full overflow-hidden rounded-full bg-line",
        size === "lg" ? "h-4" : "h-2.5",
        className,
      )}
    >
      <div
        className={cn(
          "absolute inset-0 rounded-full transition-transform duration-250 ease-out-strong reduce-motion:transition-none",
          FILL[tone],
        )}
        style={{ transform: `translateX(${(share - 1) * 100}%)` }}
      >
        {size === "lg" && shine && (
          <span className="absolute top-[3px] right-2.5 left-2.5 h-[4px] rounded-full bg-white/35" />
        )}
      </div>
    </div>
  );
}
