import { DIAGRAM_PARTS, DIAGRAM_VIEWBOX } from "@/lib/summary/region-diagram";
import { BODY_REGION_LABELS, type BodyRegion } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

/**
 * Where the owner pointed, on a plain side-view diagram of a pet, for the
 * vet summary. The picked region is filled in ube; the words beside it
 * ("Where: …") say the same, so the colour never carries it alone.
 */
export function RegionDiagram({
  region,
  className,
}: {
  region: BodyRegion;
  className?: string;
}) {
  const { width, height } = DIAGRAM_VIEWBOX;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Diagram of the pet with the ${BODY_REGION_LABELS[region].toLowerCase()} marked`}
      className={cn("h-auto w-40", className)}
    >
      {DIAGRAM_PARTS.map((part, index) => {
        const picked = part.region === region;
        return (
          <path
            key={index}
            d={part.d}
            strokeWidth={picked ? 2.5 : 1.5}
            strokeLinejoin="round"
            className={
              picked
                ? "fill-ube-tint stroke-ube-ink"
                : part.far
                  ? "fill-line stroke-ink"
                  : "fill-snow stroke-ink"
            }
          />
        );
      })}
    </svg>
  );
}
