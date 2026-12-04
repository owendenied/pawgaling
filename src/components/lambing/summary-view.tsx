import { Download } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import type { SummaryLinkInfo } from "@/lib/data/summary";
import { manilaDay } from "@/lib/format/dates";
import type { VetSummary } from "@/lib/types/summary";

import { DocPage, PrintButton } from "./doc-page";
import { PetFace } from "./pet-face";
import { ShareSheet } from "./share-sheet";
import { SummaryPaper } from "./summary-paper";
import { WrittenEditing, WrittenQuestions, WrittenTop } from "./written-slots";

/**
 * The vet summary in the new look: a document on the paper, with no pet
 * stage or dock. Download PDF is the one main action, since clinic signal
 * can be weak; sharing a link opens in a sheet; printing keeps only the
 * document. An owner reads the written part as the vet will and edits it
 * in place.
 */
export function SummaryView({
  id,
  petId,
  summary,
  links,
  owner,
}: {
  /** The summary page's id. */
  id: string;
  petId: string;
  summary: VetSummary;
  links: readonly SummaryLinkInfo[];
  /** A signed-in owner, who can share and edit; false in the demo. */
  owner: boolean;
}) {
  const year = Number(manilaDay(summary.preparedAt).slice(0, 4));
  const paper = (
    <SummaryPaper
      summary={summary}
      face={<PetFace petId={petId} size={64} className="shrink-0" />}
      top={
        owner ? (
          <WrittenTop
            summaryId={id}
            written={summary.written}
            preparedYear={year}
          />
        ) : undefined
      }
      questions={
        owner ? <WrittenQuestions written={summary.written} /> : undefined
      }
    />
  );

  return (
    <DocPage
      title={`Vet summary: ${summary.pet.name}`}
      closeHref={`/records?pet=${petId}`}
      closeLabel="Close the summary"
    >
      <div className="flex flex-wrap gap-2.5 px-4 pb-4 lg:px-0 lg:pb-[18px] print:hidden">
        {/* A plain link, so the browser downloads the file itself. */}
        <a href={`/summary/${id}/pdf`} download className={buttonVariants()}>
          <Download aria-hidden />
          Download PDF
        </a>
        <ShareSheet summaryId={id} links={links} saving={owner} />
        <PrintButton />
      </div>
      <p className="mx-4 mb-4 text-[13.5px] font-bold text-paper-muted lg:mx-0 lg:mb-[18px] print:hidden">
        Clinic signal can be weak. Download the PDF before you go, so it opens
        without internet.
      </p>
      {owner ? <WrittenEditing>{paper}</WrittenEditing> : paper}
    </DocPage>
  );
}
