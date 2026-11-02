import Link from "next/link";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { MotionPreferences } from "@/components/design/motion-preferences";

import { AppNav } from "./app-nav";

/**
 * The frame of the signed-in app: a slim header and bottom tabs on
 * phones, a side rail on larger screens, and a skip link for keyboards.
 * `banner` sits above every screen, e.g. the demo notice.
 */
export function AppShell({
  banner,
  children,
}: {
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
      <div className="flex min-h-dvh flex-col md:pl-64 print:pl-0">
        <header className="sticky top-0 z-30 border-b-2 border-border bg-paper px-4 py-3 md:hidden print:hidden">
          <Link
            href="/home"
            aria-label="pawgaling, home"
            className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
          >
            <Wordmark className="text-2xl" />
          </Link>
        </header>
        {banner}
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
      </div>
      <AppNav />
    </MotionPreferences>
  );
}
