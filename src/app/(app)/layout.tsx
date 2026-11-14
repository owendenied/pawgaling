import { AppShell } from "@/components/shell/app-shell";
import { DemoBanner } from "@/components/shell/demo-banner";
import type { SidebarPet } from "@/components/shell/sidebar-pets";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { formatAge } from "@/lib/format/dates";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  const chosenDemo = viewer.kind === "demo" && viewer.reason === "chosen";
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
  }));
  return (
    <AppShell pets={pets} banner={chosenDemo ? <DemoBanner /> : null}>
      {children}
    </AppShell>
  );
}
