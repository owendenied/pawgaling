import { MotionPreferences } from "@/components/design/motion-preferences";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <MotionPreferences>{children}</MotionPreferences>;
}
