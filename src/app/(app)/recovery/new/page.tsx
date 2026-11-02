import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { StartPlanForm } from "@/components/recovery/start-plan-form";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { FALLBACK_WATCH_FOR } from "@/lib/safety/medication-filter";
import { BODY_REGION_LABELS } from "@/lib/types/body-regions";

export const metadata: Metadata = { title: "Start a recovery plan" };

export default async function NewPlanPage({
  searchParams,
}: PageProps<"/recovery/new">) {
  const viewer = await requireViewer();
  const checkId = (await searchParams).check;
  const check = typeof checkId === "string" ? await getCheck(checkId) : null;
  const pet = (await getPets()).find((item) => item.id === check?.petId);
  if (!check || !pet) notFound();
  // The demo saves nothing; its sample pet already has a plan to look at.
  if (viewer.kind === "demo") redirect(`/recovery?pet=${pet.id}`);

  const { plan } = activeRecovery(await getPetRecovery(pet.id));
  if (!check.result || plan) {
    return (
      <Page mood="results" title="Start a recovery plan">
        <p className="text-lg">
          {plan
            ? `${pet.name} already has a recovery plan: ${plan.title}. Finish or stop it before starting another.`
            : "This check doesn't have a result yet, so there's nothing to plan from."}
        </p>
        <Link
          href={plan ? `/recovery?pet=${pet.id}` : `/check/${check.id}`}
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          {plan ? "Open the recovery plan" : "Back to the check"}
        </Link>
      </Page>
    );
  }

  const watchFor =
    check.result.ai?.watchFor ??
    check.result.redFlagMatches.map((match) => match.message);
  return (
    <Page
      mood="results"
      title={`Pagaling ka, ${pet.name}!`}
      description="A recovery plan checks in on how it's going, with a reminder each time."
    >
      <StartPlanForm
        checkId={check.id}
        petName={pet.name}
        defaultTitle={
          check.bodyRegion ? BODY_REGION_LABELS[check.bodyRegion] : ""
        }
        watchFor={watchFor.length > 0 ? watchFor : [FALLBACK_WATCH_FOR]}
        followUpHours={check.result.ai?.followUp.checkInAfterHours ?? 24}
      />
    </Page>
  );
}
