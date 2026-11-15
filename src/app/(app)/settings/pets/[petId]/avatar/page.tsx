import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Page } from "@/components/shell/page";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { idSchema } from "@/lib/types/common";

import { ProfileAvatarEditor } from "./profile-avatar-editor";

export const metadata: Metadata = { title: "Edit pet avatar" };

export default async function PetAvatarSettingsPage({
  params,
}: PageProps<"/settings/pets/[petId]/avatar">) {
  const { petId } = await params;
  if (!idSchema.safeParse(petId).success) notFound();

  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
  const pet = pets.find(({ id }) => id === petId);
  if (!pet) notFound();

  const saving = viewer.kind === "owner";
  return (
    <Page mood="results" title={`${pet.name}’s avatar`}>
      <Link
        href="/settings"
        className="inline-flex min-h-11 items-center rounded-lg font-extrabold text-ube underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube"
      >
        Back to Settings
      </Link>
      <ProfileAvatarEditor
        key={pet.id}
        petId={pet.id}
        name={pet.name}
        species={pet.species}
        initialTraits={pet.traits}
        saving={saving}
        canReadPhoto={saving && Boolean(pet.photoPath)}
      />
    </Page>
  );
}
