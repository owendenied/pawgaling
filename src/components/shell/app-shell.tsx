import type { ReactNode } from "react";

import { MotionPreferences } from "@/components/design/motion-preferences";
import { ServiceWorker } from "@/components/pwa/service-worker";

import { AppSidebar } from "./app-sidebar";
import { BottomNav } from "./bottom-nav";
import type { SidebarPet } from "./sidebar-pets";
import { TopBar } from "./top-bar";

export interface ShellViewer {
  kind: "owner" | "demo";
  email: string | null;
  canSignOut: boolean;
}

/**
 * The frame of the signed-in app, modeled after Duolingo's crisp 3-breakpoint
 * shell:
 * - phones (< 768px): slim top bar with accessible sign-out + 5-item bottom bar
 * - tablets (768–1023px): top bar with full-color nav icons + sign-out
 * - desktop (1024px+): full-hideable left sidebar (`256px`) with uppercase
 *   Duolingo nav pills, pet switcher, and 1-click sign-out footer
 */
export function AppShell({
  pets,
  viewer,
  banner,
  children,
}: {
  pets: readonly SidebarPet[];
  viewer?: ShellViewer;
  banner?: ReactNode;
  children: ReactNode;
}) {
  return (
    <MotionPreferences>
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-card px-4 py-2 font-extrabold text-ube focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="lg:flex">
        <AppSidebar pets={pets} viewer={viewer} />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col bg-snow">
          <TopBar viewer={viewer} />
          {banner}
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
        </div>
      </div>
      <BottomNav />
      <ServiceWorker />
    </MotionPreferences>
  );
}
