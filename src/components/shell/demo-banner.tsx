import Link from "next/link";

/**
 * Shown across the app while a visitor tries the sample pets. It steps
 * aside on an emergency screen, which shows one thing only.
 */
export function DemoBanner() {
  return (
    <div
      role="region"
      aria-label="Demo"
      className="border-b-2 border-mango bg-mango-tint px-4 py-2 text-[14px] font-semibold text-mango-ink md:px-8 md:text-[15px] print:hidden emergency:hidden"
    >
      <p className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span>Sample pets: nothing is saved.</span>
        <Link
          href="/sign-up"
          className="rounded-md font-extrabold text-mango-ink underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
