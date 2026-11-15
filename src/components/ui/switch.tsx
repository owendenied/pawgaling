import { cn } from "@/lib/utils";

/**
 * The visible part of a switch, drawn right after a native
 * `<input type="checkbox" role="switch" className="peer sr-only">` in the
 * same label. A 52 × 32 track; the knob slides on a quick, slightly
 * springy curve (it jumps with reduced motion). Off is a cloud track with
 * an input border and a muted knob; on is ube with a white knob carrying
 * a tick, so the state never rests on colour.
 */
export function SwitchTrack({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative h-8 w-[52px] shrink-0 rounded-full border-2 border-input bg-cloud",
        "peer-checked:border-ube peer-checked:bg-ube",
        "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
        "peer-disabled:border-line peer-disabled:bg-line",
        // The knob.
        "after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-muted after:transition-[translate,background-color] after:duration-200 after:ease-[cubic-bezier(0.34,1.4,0.64,1)]",
        "peer-checked:after:translate-x-5 peer-checked:after:bg-white",
        "reduce-motion:after:transition-none",
        // The tick on the knob, shown when on.
        "before:absolute before:top-[9px] before:left-[29px] before:z-10 before:h-[7px] before:w-[11px] before:-rotate-45 before:border-b-[2.5px] before:border-l-[2.5px] before:border-ube before:opacity-0 before:transition-opacity before:duration-150 peer-checked:before:opacity-100",
        className,
      )}
    />
  );
}
