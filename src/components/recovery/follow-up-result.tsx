import Link from "next/link";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CheckInResult } from "@/lib/types/recovery";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";

/**
 * A check-in's follow-up comparison, with the disclaimer built into the
 * card, and a plain note when the urgency went up.
 */
export function FollowUpResult({
  name,
  petId,
  result,
  before,
}: {
  name: string;
  petId: string;
  result: CheckInResult;
  /** The plan's urgency before this check-in. */
  before: Urgency;
}) {
  const raised =
    URGENCY_LEVELS.indexOf(result.urgency) < URGENCY_LEVELS.indexOf(before);
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="justify-items-start">
          <UrgencyBadge urgency={result.urgency} />
          {result.ai && (
            <CardTitle className="mt-2 text-xl">{result.ai.summary}</CardTitle>
          )}
        </CardHeader>
        {result.ai && (
          <CardContent className="flex flex-col gap-4">
            {raised && (
              <p className="font-extrabold">
                Pawgaling raised the urgency because {name} isn&apos;t
                improving.
              </p>
            )}
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {result.ai.observations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3 className="text-lg font-extrabold">
              {result.urgency === "monitor"
                ? "See a vet if:"
                : "Go to a vet now if:"}
            </h3>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {result.ai.watchFor.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </CardContent>
        )}
        <CardFooter>
          <ResultDisclaimer disclaimer={result.disclaimer} />
        </CardFooter>
      </Card>
      <Link
        href={`/recovery?pet=${petId}`}
        className={buttonVariants({ size: "lg" })}
      >
        Back to the recovery plan
      </Link>
    </div>
  );
}
