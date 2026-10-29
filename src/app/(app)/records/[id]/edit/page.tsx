import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeleteRecordButton } from "@/components/records/delete-record-button";
import { RecordForm } from "@/components/records/record-form";
import { Page } from "@/components/shell/page";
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
    <Page mood="results" title="Edit record" description={`For ${pet.name}.`}>
      <RecordForm
        petId={pet.id}
        species={pet.species}
        recordId={record.id}
        initial={recordFormFrom(record)}
        saving={owner}
      />
      {owner && (
        <section aria-labelledby="delete" className="mt-10">
          <h2 id="delete" className="text-lg font-extrabold">
            Don&apos;t need it?
          </h2>
          <p className="mt-1 mb-3 text-muted-foreground">
            Delete a record that was added by mistake.
          </p>
          <DeleteRecordButton
            recordId={record.id}
            description={`${record.name}, given ${formatFullDate(record.givenOn)}, leaves ${pet.name}'s records.`}
          />
        </section>
      )}
    </Page>
  );
}
