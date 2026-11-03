import { AppShell } from "@/components/shell/app-shell";
import { DemoBanner } from "@/components/shell/demo-banner";
import type { SidebarPet } from "@/components/shell/sidebar-pets";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { formatAge } from "@/lib/format/dates";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  const chosenDemo = viewer.kind === "demo" && viewer.reason === "chosen";
  const now = new Date();
  // For the desktop sidebar's pet list.
  const pets: SidebarPet[] = (await getPets()).map((pet) => ({
    id: pet.id,
    name: pet.name,
    subtitle: `${pet.breed} · ${formatAge(pet.birthDate, now)}`,
    coat: pet.traits.coatPrimary,
  }));
  return (
    <AppShell pets={pets} banner={chosenDemo ? <DemoBanner /> : null}>
      {children}
    </AppShell>
  );
}
