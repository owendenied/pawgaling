import { Info } from "lucide-react";

import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";

/** The AI disclaimer in English and Filipino, part of every result card. */
export function ResultDisclaimer() {
  return (
    <div className="flex gap-2 text-sm text-muted-foreground">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-col gap-1">
        <p>{DISCLAIMER_EN}</p>
        <p lang="fil">{DISCLAIMER_FIL}</p>
      </div>
    </div>
  );
}
