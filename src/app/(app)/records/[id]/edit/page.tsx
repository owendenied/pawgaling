import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeleteRecordButton } from "@/components/records/delete-record-button";
import { RecordForm } from "@/components/records/record-form";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets, getRecord } from "@/lib/data";
import { formatFullDate } from "@/lib/format/dates";
import { recordFormFrom } from "@/lib/records/form";

export const metadata: Metadata = { title: "Edit record" };

export default async function EditRecordPage({
  params,
}: PageProps<"/records/[id]/edit">) {
  const { id } = await params;
  const [viewer, pets, record] = await Promise.all([
    requireViewer(),
    getPets(),
    getRecord(id),
  ]);
  const pet = record && pets.find((p) => p.id === record.petId);
  if (!record || !pet) notFound();
  const owner = viewer.kind === "owner";

  return (
    <RecordForm
      petId={pet.id}
      species={pet.species}
      recordId={record.id}
      initial={recordFormFrom(record)}
      saving={owner}
      title="Edit record"
      description={`For ${pet.name}.`}
      after={
        owner && (
          // Away from Save, at the end of the form, so it's never the
          // thing tapped by mistake; the dialog asks again.
          <section
            aria-labelledby="delete"
            className="mt-4 flex flex-col items-start gap-3 border-t-2 border-line pt-6"
          >
            <div>
              <h2 id="delete" className="type-option text-ink">
                Don&apos;t need it?
              </h2>
              <p className="mt-0.5 type-caption text-muted">
                Delete a record that was added by mistake.
              </p>
            </div>
            <DeleteRecordButton
              recordId={record.id}
              description={`${record.name}, given ${formatFullDate(record.givenOn)}, leaves ${pet.name}'s records.`}
            />
          </section>
        )
      }
    />
  );
}
