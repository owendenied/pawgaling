import { MotionPreferences } from "@/components/design/motion-preferences";

export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionPreferences>
      <div className="flex min-h-dvh flex-col">{children}</div>
    </MotionPreferences>
  );
}
