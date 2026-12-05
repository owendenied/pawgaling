import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { isTraitGroup } from "@/components/avatar/trait-editor";
import { Page } from "@/components/shell/page";
import { requireViewer } from "@/lib/auth/viewer";
import { consentHref } from "@/lib/consent";
import { hasCurrentConsent } from "@/lib/consent-status";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { demoPetPhotoUrl } from "@/lib/mock";
import { idSchema } from "@/lib/types/common";

import { ProfileAvatarEditor } from "./profile-avatar-editor";

export const metadata: Metadata = { title: "Edit pet avatar" };

export default async function PetAvatarSettingsPage({
  params,
  searchParams,
}: PageProps<"/settings/pets/[petId]/avatar">) {
  const [{ petId }, query, viewer, pets] = await Promise.all([
    params,
    searchParams,
    requireViewer(),
    getPets(),
  ]);
  if (!idSchema.safeParse(petId).success) notFound();

  const pet = pets.find(({ id }) => id === petId);
  if (!pet) notFound();

  const saving = viewer.kind === "owner";
  const [photoUrls, consented] = await Promise.all([
    getPetPhotoUrls([pet]),
    // The demo uploads nothing, so it never needs the consent screen.
    saving ? hasCurrentConsent() : true,
  ]);
  const initialGroup =
    typeof query.part === "string" && isTraitGroup(query.part)
      ? query.part
      : undefined;
  const initialCompare = query.compare === "1" || query.compare === "true";

  return (
    <Page
      mood="petWorld"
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
      <ProfileAvatarEditor
        key={pet.id}
        petId={pet.id}
        name={pet.name}
        species={pet.species}
        initialTraits={pet.traits}
        photoUrl={
          photoUrls[pet.id] ??
          (viewer.kind === "demo" ? demoPetPhotoUrl(pet.id) : null)
        }
        initialGroup={initialGroup}
        initialCompare={initialCompare}
        saving={saving}
        canReadPhoto={saving && Boolean(pet.photoPath)}
        hasPhoto={Boolean(pet.photoPath)}
        consentFirst={
          consented ? null : consentHref(`/settings/pets/${pet.id}/avatar`)
        }
      />
    </Page>
  );
}
