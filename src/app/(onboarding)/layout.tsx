import { MotionPreferences } from "@/components/design/motion-preferences";
import { LambingProvider } from "@/components/lambing/look-context";
import { requireViewer } from "@/lib/auth/viewer";
import { getShellPets } from "@/lib/data/shell-pets";
import { getLook } from "@/lib/design/get-look";

export default async function OnboardingLayout({ children }: LayoutProps<"/">) {
  await requireViewer();
  if ((await getLook()) !== "lambing") {
    return (
      <MotionPreferences>
        <div className="flex min-h-dvh flex-col">{children}</div>
      </MotionPreferences>
    );
  }

  // The new look stands onboarding on the paper too, with the owner's
  // pets known to the stage.
  const { owned, faces } = await getShellPets(new Date());
  return (
    <MotionPreferences>
      <LambingProvider pets={owned} faces={faces}>
        <div data-look="lambing" className="flex min-h-dvh flex-col bg-paper">
          {children}
        </div>
      </LambingProvider>
    </MotionPreferences>
  );
}
