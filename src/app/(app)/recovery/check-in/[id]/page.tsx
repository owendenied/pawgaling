import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { QueueMoment } from "@/components/avatar/queue-moment";
import { FinishCheck } from "@/components/check/finish-check";
import { EmergencyView } from "@/components/check/result-views";
import { CheckInMedia } from "@/components/recovery/check-in-media";
import { FollowUpResult } from "@/components/recovery/follow-up-result";
import { Page } from "@/components/shell/page";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck, getCheckMediaUrls } from "@/lib/data/checks";
import { getCheckIn, getPetRecovery } from "@/lib/data/recovery";
import { formatDayAndTime } from "@/lib/format/dates";

export const metadata: Metadata = { title: "Check-in result" };

export default async function CheckInResultPage({
  params,
}: PageProps<"/recovery/check-in/[id]">) {
  const now = new Date();
  const found = await getCheckIn((await params).id);
  const pet = (await getPets()).find((item) => item.id === found?.plan.petId);
  if (!found || !pet) notFound();
  const { checkIn, plan } = found;
  if (!checkIn.completedAt) redirect(`/recovery/check-in?pet=${pet.id}`);
  const title = `${pet.name}'s check-in`;
  const when = formatDayAndTime(checkIn.completedAt, now);

  if (!checkIn.result) {
    // Saved, but the comparison didn't finish: e.g. the owner left, or
    // the AI was busy.
    return (
      <Page mood="results" title={title} description={when}>
        <FinishCheck
          checkId={checkIn.id}
          pet={pet}
          look="Comparing with the first clip"
          route="follow-up"
          action="Compare it now"
          message="Your check-in is saved, but it hasn't been compared yet."
          back={{
            href: `/recovery?pet=${pet.id}`,
            label: "Back to the recovery plan",
          }}
        />
      </Page>
    );
  }

  if (checkIn.result.urgency === "go_now") {
    return (
      <EmergencyView
        pet={pet}
        check={null}
        result={checkIn.result}
        bitten={false}
      />
    );
  }

  // "Raised" compares with the previous result: the last check-in's, or
  // the one that started the plan.
  const [recovery, source, media, viewer] = await Promise.all([
    getPetRecovery(pet.id),
    plan.sourceCheckId ? getCheck(plan.sourceCheckId) : null,
    getCheckMediaUrls(checkIn),
    requireViewer(),
  ]);
  const previous = recovery.checkIns
    .filter(
      (item) =>
        item.planId === plan.id &&
        item.id !== checkIn.id &&
        item.result &&
        item.completedAt &&
        Date.parse(item.completedAt) < Date.parse(checkIn.completedAt!),
    )
    .sort((a, b) => Date.parse(a.completedAt!) - Date.parse(b.completedAt!))
    .at(-1);
  const before =
    previous?.result?.urgency ??
    source?.result?.urgency ??
    checkIn.result.urgency;

  // A check-in that went well earns a small happy wave at home next time,
  // never one that's worse or raised the urgency.
  const rank = { monitor: 0, see_vet_soon: 1, go_now: 2 } as const;
  const wentWell =
    checkIn.result.ai !== null &&
    checkIn.result.ai.trend !== "worse" &&
    rank[checkIn.result.urgency] <= rank[before];

  return (
    <Page mood="results" title={title} description={when}>
      {wentWell && <QueueMoment petId={pet.id} moment="wave" />}
      <FollowUpResult
        name={pet.name}
        petId={pet.id}
        checkInId={checkIn.id}
        result={checkIn.result}
        before={before}
      />
      <div className="mt-8">
        {/* An owner can delete their own files; the demo's sample clips stay. */}
        <CheckInMedia
          checkInId={checkIn.id}
          name={pet.name}
          media={media}
          deletable={viewer.kind === "owner"}
        />
      </div>
    </Page>
  );
}
