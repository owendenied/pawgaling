import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SummaryView } from "@/components/lambing/summary-view";
import { Page } from "@/components/shell/page";
import { SharePanel } from "@/components/summary/share-panel";
import { SummaryActions } from "@/components/summary/summary-actions";
import { SummaryDocument } from "@/components/summary/summary-document";
import { WrittenEditor } from "@/components/summary/written-editor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireViewer } from "@/lib/auth/viewer";
import { getSummaryLinks, getVetSummary } from "@/lib/data/summary";
import { getLook } from "@/lib/design/get-look";
import { formatFullDate, manilaDay } from "@/lib/format/dates";

export const metadata: Metadata = { title: "Vet summary" };

/**
 * A pet's vet summary, to download, print or share with the vet. Opened
 * from Records (a pet), a check result (that check) or a recovery plan.
 */
export default async function SummaryPage({
  params,
}: PageProps<"/summary/[id]">) {
  const { id } = await params;
  const [viewer, found, look] = await Promise.all([
    requireViewer(),
    getVetSummary(id),
    getLook(),
  ]);
  if (!found) notFound();
  const { summary, pet } = found;
  const links = await getSummaryLinks(pet.id);

  if (look === "lambing")
    return (
      <SummaryView
        id={id}
        petId={pet.id}
        summary={summary}
        links={links}
        owner={viewer.kind === "owner"}
      />
    );

  return (
    <Page
      mood="results"
      title={`Vet summary: ${pet.name}`}
      description={`Prepared ${formatFullDate(manilaDay(summary.preparedAt))} with Pawgaling`}
    >
      {/* The toolbar sits under the title and its date, which a pet's
          name can make long, so it never splits the two. */}
      <SummaryActions pdfHref={`/summary/${id}/pdf`} />
      {/* A share link needs signal at the clinic; a saved PDF doesn't. */}
      <p className="mt-3 text-muted print:hidden">
        Clinic signal can be weak. Download the PDF before you go, so it opens
        on your phone without internet.
      </p>
      <Card className="mt-6 print:hidden">
        <CardHeader>
          <CardTitle>
            <h2>Share with your vet</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SharePanel
            summaryId={id}
            links={links}
            saving={viewer.kind === "owner"}
          />
        </CardContent>
      </Card>
      <div className="mt-6">
        <SummaryDocument
          summary={summary}
          written={
            viewer.kind === "owner" ? (
              // A new draft or a save changes the key, which starts the
              // editor afresh with what was saved.
              <WrittenEditor
                key={JSON.stringify(summary.written)}
                summaryId={id}
                written={summary.written}
              />
            ) : undefined
          }
        />
      </div>
    </Page>
  );
}
