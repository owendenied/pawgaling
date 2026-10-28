import { Button } from "@/components/ui/button";
import {
  BODY_REGION_LABELS,
  BODY_REGIONS,
  type BodyRegion,
} from "@/lib/types/body-regions";

/**
 * Every body region as a real button, so tap-to-point works with a
 * keyboard or a screen reader too. Taps on the picture and these buttons
 * call the same handler.
 */
export function RegionButtons({
  onRegionTap,
}: {
  onRegionTap: (region: BodyRegion) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Body areas"
      className="flex flex-wrap justify-center gap-2"
    >
      {BODY_REGIONS.map((region) => (
        <Button
          key={region}
          size="sm"
          variant="secondary"
          onClick={() => onRegionTap(region)}
        >
          {BODY_REGION_LABELS[region]}
        </Button>
      ))}
    </div>
  );
}
