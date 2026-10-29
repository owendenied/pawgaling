import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RecordForm } from "@/components/records/record-form";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { emptyRecordForm } from "@/lib/records/form";
import { recordKindSchema } from "@/lib/types/records";

export const metadata: Metadata = { title: "Add a record" };

export default async function NewRecordPage({
  searchParams,
}: PageProps<"/records/new">) {
  const params = await searchParams;
  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
  const pet = choosePet(pets, params.pet);
  if (!pet) redirect("/onboarding");
  const kind = recordKindSchema.safeParse(params.kind).data ?? null;

  return (
    <Page
      mood="results"
      title="Add a record"
      description={`A vaccine, deworming or vet visit for ${pet.name}.`}
    >
      <RecordForm
        petId={pet.id}
        species={pet.species}
        recordId={null}
        initial={emptyRecordForm(kind)}
        saving={viewer.kind === "owner"}
      />
    </Page>
  );
}
