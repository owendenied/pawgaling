import { Info } from "lucide-react";

import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";

/**
 * The AI disclaimer in English and Filipino, part of every result card.
 * Pass the result's saved disclaimer where there is one.
 */
export function ResultDisclaimer({
  disclaimer = { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
}: {
  disclaimer?: { en: string; fil: string };
}) {
  return (
    <div className="flex gap-2 text-sm text-muted-foreground">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-col gap-1">
        <p>{disclaimer.en}</p>
        <p lang="fil">{disclaimer.fil}</p>
      </div>
    </div>
  );
}
