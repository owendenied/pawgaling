import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CardScanFlow } from "@/components/records/card-scan-flow";
import { choosePet } from "@/components/shell/pet-switcher";
import { aiMode } from "@/lib/ai/models";
import { taskNearlyUsedUp } from "@/lib/ai/router";
import { requireViewer } from "@/lib/auth/viewer";
import { consentHref } from "@/lib/consent";
import { hasCurrentConsent } from "@/lib/consent-status";
import { getPets } from "@/lib/data";

export const metadata: Metadata = { title: "Scan a card" };

// Warns before the photo when live card reading is nearly used up today.
// A failed check just skips the warning.
async function readingBusy(): Promise<boolean> {
  if (aiMode() !== "live") return false;
  return taskNearlyUsedUp("record_scan").catch(() => false);
}

export default async function ScanCardPage({
  searchParams,
}: PageProps<"/records/scan">) {
  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) redirect("/onboarding");
  const owner = viewer.kind === "owner";
  // A card photo is an upload: agree to the current consent first. No
  // urgent signs are asked here, so asking up front holds nothing up.
  if (owner && !(await hasCurrentConsent())) {
    redirect(consentHref(`/records/scan?pet=${pet.id}`));
  }

  return (
    <CardScanFlow
      petId={pet.id}
      petName={pet.name}
      species={pet.species}
      saving={owner}
      readingBusy={owner && (await readingBusy())}
    />
  );
}
