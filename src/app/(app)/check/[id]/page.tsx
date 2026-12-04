import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AskPanel } from "@/components/ask/ask-panel";
import { FinishCheck } from "@/components/check/finish-check";
import { EmergencyView, ResultView } from "@/components/check/result-views";
import { CheckResult } from "@/components/lambing/check-result";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { askPanelProps } from "@/lib/ask/panel";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck, getCheckMediaUrls } from "@/lib/data/checks";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { getLook } from "@/lib/design/get-look";
import { formatDayAndTime } from "@/lib/format/dates";
import { buildCheckResult } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";
import type { SymptomCheck } from "@/lib/types/check";

export const metadata: Metadata = { title: "Check result" };

// The waiting screen's line for the AI step, from what the owner sent.
function lookLabel(check: SymptomCheck): string {
  const kinds = new Set(check.media.map((media) => media.kind));
  if (kinds.has("video")) return "Looking at the video";
  if (kinds.has("photo")) return "Looking at the photo";
  if (kinds.has("voice_note")) return "Listening to your voice note";
  return "Reading your description";
}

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
        {check.status === "failed" ? (
          <>
            <p className="type-body">
              We couldn&apos;t finish this check. Start a new one, and if your
              pet seems in danger, go to a vet now.
            </p>
            <Link
              href={`/check?pet=${pet.id}`}
              className={buttonVariants({ size: "lg", className: "mt-6" })}
            >
              Start a new check
            </Link>
          </>
        ) : (
          <FinishCheck checkId={check.id} pet={pet} look={lookLabel(check)} />
        )}
      </Page>
    );
  }

  const [media, recovery, viewer, look] = await Promise.all([
    getCheckMediaUrls(check),
    getPetRecovery(pet.id),
    requireViewer(),
    getLook(),
  ]);
  const props = {
    pet,
    check,
    result: check.result,
    // The demo's bite answer comes in the URL, since nothing is saved.
    bitten: check.personBitten || (await searchParams).bitten === "1",
    when: formatDayAndTime(check.createdAt, now),
    media,
    hasActivePlan: activeRecovery(recovery).plan !== null,
    // An owner can delete their own files; the demo's sample clips stay.
    deletable: viewer.kind === "owner" && Object.keys(media).length > 0,
  };
  if (check.result.urgency === "go_now") return <EmergencyView {...props} />;

  const ask = await askPanelProps(pet, { checkId: check.id });
  const askPanel = (
    <AskPanel
      petId={pet.id}
      name={pet.name}
      place={{ checkId: check.id }}
      {...ask}
    />
  );
  return look === "lambing" ? (
    <CheckResult {...props} askPanel={askPanel} />
  ) : (
    <ResultView {...props} askPanel={askPanel} />
  );
}
