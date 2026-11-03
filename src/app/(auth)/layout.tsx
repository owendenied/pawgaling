import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b-2 border-border bg-paper px-4 py-3">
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
