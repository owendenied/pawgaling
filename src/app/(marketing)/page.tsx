import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-paper px-6 text-center">
      <div>
        <h1 className="text-4xl font-extrabold text-ube">Pawgaling</h1>
        <p className="text-lg">For the days between vet visits.</p>
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">
          Pawgaling supports, but does not replace, care from a licensed
          veterinarian.
        </p>
      </div>
      <Link href="/home" className={buttonVariants({ size: "lg" })}>
        Try with a sample pet
      </Link>
    </main>
  );
}
