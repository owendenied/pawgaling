import type { Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";

// Shared summaries are for the vet who got the link: never in search
// results, and the token never leaks to another site in a Referer.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Pages opened from a share link, without an account or the app shell. */
export default function SharedLayout({ children }: LayoutProps<"/s">) {
  return (
    <div className="flex min-h-dvh flex-col bg-snow">
      <header className="border-b-2 border-line bg-snow px-4 py-3 print:hidden">
        <Link
          href="/"
          aria-label="pawgaling, home"
          className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-2xl" />
        </Link>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
