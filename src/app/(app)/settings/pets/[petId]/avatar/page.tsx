import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { isTraitGroup } from "@/components/avatar/trait-editor";
import { Page } from "@/components/shell/page";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { getLook } from "@/lib/design/get-look";
import { idSchema } from "@/lib/types/common";

import { ProfileAvatarEditor } from "./profile-avatar-editor";

export const metadata: Metadata = { title: "Edit pet avatar" };

export default async function PetAvatarSettingsPage({
  params,
  searchParams,
}: PageProps<"/settings/pets/[petId]/avatar">) {
  const [{ petId }, query, viewer, pets, look] = await Promise.all([
    params,
    searchParams,
    requireViewer(),
    getPets(),
    getLook(),
  ]);
  if (!idSchema.safeParse(petId).success) notFound();

  const pet = pets.find(({ id }) => id === petId);
  if (!pet) notFound();

  const photoUrls = await getPetPhotoUrls([pet]);
  const initialGroup =
    typeof query.part === "string" && isTraitGroup(query.part)
      ? query.part
      : undefined;
  const initialCompare = query.compare === "1" || query.compare === "true";

  const saving = viewer.kind === "owner";
  const editor = (
    <ProfileAvatarEditor
      key={pet.id}
      petId={pet.id}
      name={pet.name}
      species={pet.species}
      initialTraits={pet.traits}
      photoUrl={photoUrls[pet.id] ?? null}
      initialGroup={initialGroup}
      initialCompare={initialCompare}
      saving={saving}
      canReadPhoto={saving && Boolean(pet.photoPath)}
    />
  );
  // The new look's editor is a flow of its own, beside the pet.
  if (look === "lambing") return editor;

  return (
    <Page
      mood="results"
      title={`${pet.name}’s avatar`}
      wide
      action={
        <Link
          href="/settings"
          className="rounded-lg py-1 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Back to Settings
        </Link>
      }
    >
      {editor}
    </Page>
  );
}
