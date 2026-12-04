import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Page } from "@/components/shell/page";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getLook } from "@/lib/design/get-look";
import { idSchema } from "@/lib/types/common";

import { deletePet } from "../../../actions";
import { PetDetailsEditor } from "./pet-details-editor";

export const metadata: Metadata = { title: "Edit pet details" };

/** A pet's name, breed, birthday, sex and weight, after onboarding. */
export default async function PetDetailsSettingsPage({
  params,
}: PageProps<"/settings/pets/[petId]/details">) {
  const { petId } = await params;
  if (!idSchema.safeParse(petId).success) notFound();

  const [viewer, pets, look] = await Promise.all([
    requireViewer(),
    getPets(),
    getLook(),
  ]);
  const pet = pets.find(({ id }) => id === petId);
  if (!pet) notFound();

  if (look === "lambing")
    return (
      <PetDetailsEditor
        key={pet.id}
        pet={pet}
        saving={viewer.kind === "owner"}
        // The new look keeps Settings' pet rows short, so removing a pet
        // lives here, at the foot of its details.
        remove={
          viewer.kind === "owner" && (
            <div className="border-t-[1.5px] border-paper-line pt-6">
              <ConfirmDeleteButton
                wide
                label={`Delete ${pet.name}`}
                title={`Delete ${pet.name}’s profile?`}
                description={`This permanently removes ${pet.name}’s profile, symptom checks, health records, reminders, and recovery plans. This can’t be undone.`}
                confirmLabel={`Delete ${pet.name}`}
                action={deletePet.bind(null, pet.id)}
              />
              <p className="mt-2.5 text-center text-[14px] font-bold text-muted">
                Removes {pet.name}’s checks, records and photos. We’ll ask
                first.
              </p>
            </div>
          )
        }
      />
    );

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
