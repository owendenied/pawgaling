import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { MedicineForm } from "@/components/recovery/medicine-form";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { manilaDay } from "@/lib/format/dates";

export const metadata: Metadata = { title: "Add a medicine" };

export default async function NewMedicinePage({
  searchParams,
}: PageProps<"/recovery/medicines/new">) {
  const viewer = await requireViewer();
  const pet = choosePet(await getPets(), (await searchParams).pet);
  if (!pet) notFound();
  const { plan } = activeRecovery(await getPetRecovery(pet.id));
  // The demo saves nothing; a medicine needs an active plan.
  if (viewer.kind === "demo" || !plan) redirect(`/recovery?pet=${pet.id}`);

  return (
    <Page
      mood="results"
      title="Add a medicine"
      description={`For ${pet.name}'s recovery: ${plan.title}`}
    >
      <MedicineForm planId={plan.id} today={manilaDay(new Date())} />
    </Page>
  );
}
