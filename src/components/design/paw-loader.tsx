import { cn } from "@/lib/utils";

/**
 * Three toe beans bouncing in turn: the app's loading mark, never a bare
 * spinner. `label` is read to screen readers (the beans are hidden). With
 * reduced motion the beans hold still and the text carries the state.
 */
export function PawLoader({
  label,
  showLabel = false,
  tone = "ube",
  className,
}: {
  label: string;
  /** Shows the label beside the beans, not only to screen readers. */
  showLabel?: boolean;
  /** "white" for use on an ube button. */
  tone?: "ube" | "white";
  className?: string;
}) {
  return (
    <span
      role="status"
      className={cn("inline-flex items-center gap-3", className)}
    >
      <span aria-hidden className="inline-flex items-end gap-1.5">
        {[0, 1, 2].map((bean) => (
          <span
            key={bean}
            className={cn(
              "block h-3 w-2.5 animate-bean rounded-full reduce-motion:animate-none",
              tone === "white" ? "bg-white" : "bg-ube",
              bean === 1 && "h-3.5 w-3",
            )}
            style={{ animationDelay: `${bean * 140}ms` }}
          />
        ))}
      </span>
      <span className={showLabel ? "font-bold text-ink-soft" : "sr-only"}>
        {label}
      </span>
    </span>
  );
}
