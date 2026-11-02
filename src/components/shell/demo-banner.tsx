import Link from "next/link";

/** Shown across the app while a visitor tries the sample pets. */
export function DemoBanner() {
  return (
    <div className="border-b-2 border-border bg-secondary px-4 py-2 print:hidden">
      <p className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span>
          You&apos;re trying Pawgaling with sample pets. Nothing is saved.
        </span>
        <Link
          href="/sign-up"
          className="font-extrabold text-ube-press underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
