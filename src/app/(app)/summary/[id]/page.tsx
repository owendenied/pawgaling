import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Page } from "@/components/shell/page";
import { SummaryActions } from "@/components/summary/summary-actions";
import { SummaryDocument } from "@/components/summary/summary-document";
import { getVetSummary } from "@/lib/data/summary";
import { formatFullDate, manilaDay } from "@/lib/format/dates";

export const metadata: Metadata = { title: "Vet summary" };

/**
 * A pet's vet summary, to show or hand to the vet. Opened from Records
 * (a pet), a check result (that check) or a recovery plan.
 */
export default async function SummaryPage({
  params,
}: PageProps<"/summary/[id]">) {
  const { id } = await params;
  const found = await getVetSummary(id);
  if (!found) notFound();
  const { summary, pet } = found;

  return (
    <Page
      mood="results"
      title={`Vet summary: ${pet.name}`}
      description={`Prepared ${formatFullDate(manilaDay(summary.preparedAt))} with Pawgaling`}
    >
      <SummaryActions />
      <div className="mt-6">
        <SummaryDocument summary={summary} />
      </div>
    </Page>
  );
}
