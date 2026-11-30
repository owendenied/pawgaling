import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ConsentAgainFlow } from "@/components/onboarding/consent-again-flow";
import { safeNext } from "@/lib/auth/access";
import { requireViewer } from "@/lib/auth/viewer";
import { hasCurrentConsent } from "@/lib/consent-status";

export const metadata: Metadata = { title: "Before you upload" };

/**
 * Asks an owner to agree to the current consent wording before their next
 * upload (see `CONSENT_VERSION`), then returns them to `next`. Owners who
 * already agreed, and the demo, which uploads nothing, go straight on.
 */
export default async function ConsentPage({
  searchParams,
}: PageProps<"/consent">) {
  const { next: requested } = await searchParams;
  const next = safeNext(
    typeof requested === "string" ? requested : null,
    "/home",
  );
  const viewer = await requireViewer();
  if (viewer.kind !== "owner" || (await hasCurrentConsent())) redirect(next);
  return <ConsentAgainFlow next={next} />;
}
