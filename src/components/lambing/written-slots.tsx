"use client";

import {
  createContext,
  use,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import { WrittenEditor } from "@/components/summary/written-editor";
import { Button } from "@/components/ui/button";
import type { SummaryWritten } from "@/lib/types/summary";

import { DocHeading, DocList, WrittenSummary } from "./written-parts";

const EditingContext = createContext<
  [boolean, Dispatch<SetStateAction<boolean>>]
>([false, () => {}]);

/**
 * The owner's written part in the new look. The owner reads the summary
 * as the vet will, overview and timeline near the top and questions near
 * the end, with an Edit button that opens the editor in their place.
 * With nothing written yet, the editor offers to draft or write it.
 */
export function WrittenEditing({ children }: { children: ReactNode }) {
  const editing = useState(false);
  return <EditingContext value={editing}>{children}</EditingContext>;
}

/** The overview and timeline, or the editor while editing. */
export function WrittenTop({
  summaryId,
  written,
  preparedYear,
}: {
  summaryId: string;
  written: SummaryWritten | null;
  preparedYear: number;
}) {
  const [editing, setEditing] = use(EditingContext);
  if (!written || editing)
    return (
      <div className="mt-7">
        <WrittenEditor
          // A new draft or a save changes the key, which starts the
          // editor afresh with what was saved.
          key={JSON.stringify(written)}
          summaryId={summaryId}
          written={written}
          onDone={() => setEditing(false)}
          onCancel={written ? () => setEditing(false) : undefined}
        />
      </div>
    );
  return (
    <WrittenSummary
      written={written}
      preparedYear={preparedYear}
      note={
        written.model === null || written.edited
          ? undefined
          : "Check every line before you share it."
      }
      end={
        <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
          Edit
        </Button>
      }
    />
  );
}

/** The questions for the vet, hidden while the editor holds them. */
export function WrittenQuestions({
  written,
}: {
  written: SummaryWritten | null;
}) {
  const [editing] = use(EditingContext);
  if (editing || !written || written.questionsForVet.length === 0) return null;
  return (
    <>
      <DocHeading>Questions for the vet</DocHeading>
      <DocList items={written.questionsForVet} />
    </>
  );
}
