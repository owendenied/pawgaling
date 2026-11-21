import { MotionPreferences } from "@/components/design/motion-preferences";
import { ServiceWorker } from "@/components/pwa/service-worker";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionPreferences>
      {children}
      <ServiceWorker />
    </MotionPreferences>
  );
}
