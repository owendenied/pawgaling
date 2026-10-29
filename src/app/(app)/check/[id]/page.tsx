import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmergencyView, ResultView } from "@/components/check/result-views";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { formatDayAndTime } from "@/lib/format/dates";
import { buildCheckResult } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";

export const metadata: Metadata = { title: "Check result" };

export default async function CheckResultPage({
  params,
  searchParams,
}: PageProps<"/check/[id]">) {
  const now = new Date();
  const check = await getCheck((await params).id);
  const pet = (await getPets()).find((item) => item.id === check?.petId);
  if (!check || !pet) notFound();

  if (!check.result) {
    // An unfinished check that matches a red-flag rule still shows
    // emergency mode, even if saving its result failed.
    const redFlagMatches = matchRedFlags(await getRedFlagRules(), {
      species: pet.species,
      answers: check.answers,
      texts: [check.description],
    });
    if (redFlagMatches.length > 0) {
      return (
        <EmergencyView
          pet={pet}
          check={check}
          result={buildCheckResult({ redFlagMatches })}
          bitten={check.personBitten}
        />
      );
    }
    return (
      <Page
        mood="results"
        title={`${pet.name}'s check`}
        description={formatDayAndTime(check.createdAt, now)}
      >
        <p className="text-lg">
          {check.status === "failed"
            ? "We couldn't finish this check. Start a new one, and if your pet seems in danger, go to a vet now."
            : "Your check is saved and waiting to be looked at."}
        </p>
        <Link
          href={`/check?pet=${pet.id}`}
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          Back to symptom checks
        </Link>
      </Page>
    );
  }

  const props = {
    pet,
    check,
    result: check.result,
    // The demo's bite answer comes in the URL, since nothing is saved.
    bitten: check.personBitten || (await searchParams).bitten === "1",
    when: formatDayAndTime(check.createdAt, now),
  };
  return check.result.urgency === "go_now" ? (
    <EmergencyView {...props} />
  ) : (
    <ResultView {...props} />
  );
}
