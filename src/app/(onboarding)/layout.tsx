import { MotionPreferences } from "@/components/design/motion-preferences";
import { requireViewer } from "@/lib/auth/viewer";

export default async function OnboardingLayout({ children }: LayoutProps<"/">) {
  await requireViewer();
  return (
    <MotionPreferences>
      <div className="flex min-h-dvh flex-col">{children}</div>
    </MotionPreferences>
  );
}
