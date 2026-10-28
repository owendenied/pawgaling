import type { Metadata } from "next";

import { aiMode } from "@/lib/ai/models";
import { taskNearlyUsedUp } from "@/lib/ai/router";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { requireViewer } from "@/lib/auth/viewer";
import { CONSENT_VERSION } from "@/lib/consent";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Get started" };

// True when the owner already agreed to this version of the consent
// screen, e.g. when they come back to add a second pet.
async function hasCurrentConsent(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("consents")
    .select("id")
    .eq("version", CONSENT_VERSION)
    .limit(1);
  return (data?.length ?? 0) > 0;
}

// Warns on the photo step when live photo reading is nearly used up
// today. A failed check just skips the warning.
async function readingBusy(): Promise<boolean> {
  if (aiMode() !== "live") return false;
  return taskNearlyUsedUp("traits").catch(() => false);
}

export default async function OnboardingPage() {
  const viewer = await requireViewer();
  const owner = viewer.kind === "owner";

  return (
    <OnboardingFlow
      saving={owner}
      consented={owner && (await hasCurrentConsent())}
      readingBusy={owner && (await readingBusy())}
    />
  );
}
