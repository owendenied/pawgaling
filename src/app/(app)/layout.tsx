import { LambingShell } from "@/components/lambing/lambing-shell";
import { AppShell } from "@/components/shell/app-shell";
import { requireViewer } from "@/lib/auth/viewer";
import { getLanguage } from "@/lib/copy/language";
import { LanguageProvider } from "@/lib/copy/language-provider";
import { getShellPets } from "@/lib/data/shell-pets";
import { getLook } from "@/lib/design/get-look";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await requireViewer();
  // For the desktop sidebar's pet list (and the new look's stages).
  const { owned, faces: pets } = await getShellPets(new Date());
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
        <LambingShell owned={owned} pets={pets}>
          {children}
        </LambingShell>
      ) : (
        <AppShell pets={pets} viewer={shellViewer}>
          {children}
        </AppShell>
      )}
    </LanguageProvider>
  );
}
