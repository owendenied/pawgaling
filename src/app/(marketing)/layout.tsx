import { Preload3d } from "@/components/avatar/preload-3d";
import { MotionPreferences } from "@/components/design/motion-preferences";
import { ServiceWorker } from "@/components/pwa/service-worker";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionPreferences>
      {children}
      {/* Visitors who try a sample pet next find its room ready. The
          landing page already loads both sample pets' models itself, and
          the other rooms can wait until someone is in the app. */}
      <Preload3d species={[]} rooms={["living-room"]} />
      <ServiceWorker />
    </MotionPreferences>
  );
}
