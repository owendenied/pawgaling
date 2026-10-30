import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CardScanFlow } from "@/components/records/card-scan-flow";
import { Page } from "@/components/shell/page";
import { choosePet } from "@/components/shell/pet-switcher";
import { aiMode } from "@/lib/ai/models";
import { taskNearlyUsedUp } from "@/lib/ai/router";
import { requireViewer } from "@/lib/auth/viewer";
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

  return (
    <Page
      mood="results"
      title="Scan a card"
      description={`Read the vaccine and deworming lines from ${pet.name}'s card. You check every line before it's saved.`}
    >
      <CardScanFlow
        petId={pet.id}
        petName={pet.name}
        species={pet.species}
        saving={owner}
        readingBusy={owner && (await readingBusy())}
      />
    </Page>
  );
}
