import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Page } from "@/components/shell/page";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { idSchema } from "@/lib/types/common";

import { PetDetailsEditor } from "./pet-details-editor";

export const metadata: Metadata = { title: "Edit pet details" };

/** A pet's name, breed, birthday, sex and weight, after onboarding. */
export default async function PetDetailsSettingsPage({
  params,
}: PageProps<"/settings/pets/[petId]/details">) {
  const { petId } = await params;
  if (!idSchema.safeParse(petId).success) notFound();

  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
  const pet = pets.find(({ id }) => id === petId);
  if (!pet) notFound();

  return (
    <Page
      mood="flow"
      title={`${pet.name}’s details`}
      action={
        <Link
          href="/settings"
          className="rounded-lg py-1 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Back to Settings
        </Link>
      }
    >
      <PetDetailsEditor
        key={pet.id}
        pet={pet}
        saving={viewer.kind === "owner"}
      />
    </Page>
  );
}
