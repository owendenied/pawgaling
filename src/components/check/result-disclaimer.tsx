import { Info } from "lucide-react";

import { DISCLAIMER_EN, DISCLAIMER_FIL } from "@/lib/safety/disclaimers";

/**
 * The AI disclaimer in English and Filipino, part of every result card.
 * Pass the result's saved disclaimer where there is one.
 */
export function ResultDisclaimer({
  disclaimer = { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
  boxed = false,
}: {
  disclaimer?: { en: string; fil: string };
  /** The new look: a paper box under the summary, no icon. */
  boxed?: boolean;
}) {
  if (boxed)
    return (
      <div className="flex flex-col gap-1.5 rounded-[18px] bg-paper px-4 py-3.5 text-[13.5px] leading-normal font-bold text-paper-muted">
        <p>{disclaimer.en}</p>
        <p lang="fil">{disclaimer.fil}</p>
      </div>
    );
  return (
    <div className="flex gap-2 text-sm text-muted">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-col gap-1">
        <p>{disclaimer.en}</p>
        <p lang="fil">{disclaimer.fil}</p>
      </div>
    </div>
  );
}
