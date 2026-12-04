import Link from "next/link";

import { LostPage } from "@/components/lambing/lost-page";
import { SpeciesFace } from "@/components/onboarding/species-face";
import { buttonVariants } from "@/components/ui/button";
import { getLook } from "@/lib/design/get-look";
import { samplePetLook } from "@/lib/mock/sample-look";

/**
 * A pet, check or record that isn't there, inside the app. The app shell
 * already carries the wordmark, the navigation and the `<main>`
 * landmark, so this is only the line and the way back to Home.
 */
export default async function AppNotFound() {
  if ((await getLook()) === "lambing")
    return <LostPage fallback={samplePetLook()} homeHref="/home" />;

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <span
        aria-hidden
        className="mb-6 flex size-32 items-center justify-center rounded-full bg-ube-tint"
      >
        <SpeciesFace species="dog" className="size-20 md:size-20" />
      </span>
      <h1 className="type-title">This page isn&apos;t here</h1>
      <p className="mt-3 type-body">
        The link may be old, or the address has a typo.
      </p>
      <Link
        href="/home"
        className={buttonVariants({ size: "lg", className: "mt-8 w-full" })}
      >
        Go home
      </Link>
    </div>
  );
}
