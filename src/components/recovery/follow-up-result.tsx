import Link from "next/link";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { buttonVariants } from "@/components/ui/button";
import { Tick } from "@/components/ui/option-card";
import type { CheckInResult } from "@/lib/types/recovery";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";

const TRENDS = { better: "Better", same: "About the same", worse: "Worse" };

/**
 * A check-in's follow-up comparison, on a calm results screen: the
 * urgency and the summary first, what changed, and the disclaimer in the
 * same card's footer, always visible; then the signs to watch for on a
 * quiet block of their own. A "Better" trend earns one calamansi tick
 * that fades in (results never bounce), and nothing more; the
 * celebration waits for the path. A plain note says so when the urgency
 * went up.
 */
export function FollowUpResult({
  name,
  petId,
  result,
  before,
  checkInId,
}: {
  name: string;
  petId: string;
  /** The saved check-in this result belongs to; none in the demo. */
  checkInId?: string;
  result: CheckInResult;
  /** The plan's urgency before this check-in. */
  before: Urgency;
}) {
  const raised =
    URGENCY_LEVELS.indexOf(result.urgency) < URGENCY_LEVELS.indexOf(before);
  const trend = result.ai?.trend;
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col items-start gap-4 overflow-hidden rounded-card border-2 border-line bg-snow p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <UrgencyBadge urgency={result.urgency} />
          {trend && (
            <span className="inline-flex items-center gap-2 text-[17px] font-extrabold text-ink">
              {trend === "better" && (
                <span className="flex size-8 animate-fade-in items-center justify-center rounded-full bg-calamansi text-ink">
                  <Tick className="size-5" />
                </span>
              )}
              {TRENDS[trend]}
            </span>
          )}
        </div>
        {result.ai && (
          <>
            <p className="type-section text-ink">{result.ai.summary}</p>
            {raised && (
              <p className="type-option text-ink">
                Pawgaling raised the urgency because {name} isn&apos;t
                improving.
              </p>
            )}
            <ul className="flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
              {result.ai.observations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {/* Part of the result card, as on a check's result: never a
            separate block that can be read past. */}
        <div className="-mx-5 mt-1 -mb-5 self-stretch border-t-2 border-line bg-cloud px-5 py-4 md:-mx-6 md:-mb-6 md:px-6">
          <ResultDisclaimer disclaimer={result.disclaimer} />
        </div>
      </section>

      {result.ai && (
        // Safety content, shown in full on a quiet block, as on a check's
        // result. Not a bordered card: those read as options to pick.
        <section className="rounded-card bg-cloud p-5 md:p-6">
          <h2 className="type-section text-ink">
            {result.urgency === "monitor"
              ? "See a vet if:"
              : "Go to a vet now if:"}
          </h2>
          <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
            {result.ai.watchFor.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
        </section>
      )}

      <Link
        // Names the check-in, so its stop on the timeline can pop in.
        href={`/recovery?pet=${petId}${checkInId ? `&done=${checkInId}` : ""}`}
        className={buttonVariants({ size: "lg", className: "md:self-start" })}
      >
        Back to the recovery plan
      </Link>
    </div>
  );
}
