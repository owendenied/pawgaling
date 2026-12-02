import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";

/**
 * Sign-in and sign-up: the wordmark on white, leading home, and nothing
 * else around the form.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-snow">
      <header className="px-4 py-4 md:px-8 md:py-5">
        <Link
          href="/"
          className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-[28px] md:text-[34px]" />
          <span className="sr-only">, home</span>
        </Link>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
