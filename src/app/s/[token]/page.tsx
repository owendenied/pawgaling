import type { Metadata } from "next";

import { Page } from "@/components/shell/page";
import { SummaryActions } from "@/components/summary/summary-actions";
import { SummaryDocument } from "@/components/summary/summary-document";
import { formatFullDateAndTime } from "@/lib/format/dates";
import { openSummaryLink } from "@/lib/summary/links";

export const metadata: Metadata = { title: "Vet summary" };
export const dynamic = "force-dynamic";

/**
 * A vet summary opened from a share link: read-only, no account needed,
 * exactly as it was when the owner made the link.
 */
export default async function SharedSummaryPage({
  params,
}: PageProps<"/s/[token]">) {
  const { token } = await params;
  const shared = await openSummaryLink(token);

  if (!shared) {
    return (
      <Page
        mood="results"
        title="This link doesn't open any more"
        description="It may have expired, or the pet's owner turned it off. Ask them for a new one."
      />
    );
  }

  const { summary, expiresAt } = shared;
  return (
    <Page
      mood="results"
      title={`Vet summary: ${summary.pet.name}`}
      description={`Shared by ${summary.pet.name}'s owner through Pawgaling. This link works until ${formatFullDateAndTime(expiresAt)}.`}
    >
      <SummaryActions pdfHref={`/s/${token}/pdf`} />
      <div className="mt-6">
        <SummaryDocument summary={summary} />
      </div>
    </Page>
  );
}
