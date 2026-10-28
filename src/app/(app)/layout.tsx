import { AppShell } from "@/components/shell/app-shell";
import { DemoBanner } from "@/components/shell/demo-banner";
import { requireViewer } from "@/lib/auth/viewer";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  const chosenDemo = viewer.kind === "demo" && viewer.reason === "chosen";
  return (
    <AppShell banner={chosenDemo ? <DemoBanner /> : null}>{children}</AppShell>
  );
}
