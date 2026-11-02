import type { Metadata } from "next";
import Link from "next/link";

// Shared summaries are for the vet who got the link: never in search
// results, and the token never leaks to another site in a Referer.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Pages opened from a share link, without an account or the app shell. */
export default function SharedLayout({ children }: LayoutProps<"/s">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-border bg-paper px-4 py-3 print:hidden">
        <Link href="/" className="text-xl font-extrabold text-ube">
          Pawgaling
        </Link>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
