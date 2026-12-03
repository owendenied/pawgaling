import { LambingShell } from "@/components/lambing/lambing-shell";
import { AppShell } from "@/components/shell/app-shell";
import type { SidebarPet } from "@/components/shell/sidebar-pets";
import { requireViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { LanguageProvider } from "@/lib/copy/language-provider";
import { getPets } from "@/lib/data";
import { getLook } from "@/lib/design/get-look";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { formatAge } from "@/lib/format/dates";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  const now = new Date();
  // For the desktop sidebar's pet list.
  const owned = await getPets();
  const photoUrls = await getPetPhotoUrls(owned);
  const pets: SidebarPet[] = owned.map((pet) => ({
    id: pet.id,
    name: pet.name,
    subtitle: `${pet.breed} · ${formatAge(pet.birthDate, now)}`,
    species: pet.species,
    coat: pet.traits.coatPrimary,
    photoUrl: photoUrls[pet.id],
    traits: { species: pet.species, ...pet.traits },
  }));
  const shellViewer = {
    kind: viewer.kind,
    email: viewer.kind === "owner" ? (viewer.email ?? null) : null,
    canSignOut:
      viewer.kind === "owner" ||
      (viewer.kind === "demo" && viewer.reason === "chosen"),
  } as const;
  return (
    // Client components read the language the server rendered with, so
    // their first render matches the page.
    <LanguageProvider language={await getLanguage()}>
      {(await getLook()) === "lambing" ? (
        <LambingShell pets={pets}>{children}</LambingShell>
      ) : (
        <AppShell pets={pets} viewer={shellViewer}>
          {children}
        </AppShell>
      )}
    </LanguageProvider>
  );
}
