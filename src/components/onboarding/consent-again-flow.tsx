"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { recordConsent } from "@/app/(onboarding)/onboarding/actions";
import { FlowShell } from "@/components/shell/flow-shell";

import { ConsentStep, type ConsentScreen } from "./consent-step";
import { FooterSlotProvider } from "./step-footer";

/**
 * The consent screens on their own, for an owner whose consent is from
 * an older version of the wording. Agreeing saves the new version and
 * returns to `next`, where the upload they were about to make waits.
 * Closing goes back Home without uploading anything.
 */
export function ConsentAgainFlow({ next }: { next: string }) {
  const router = useRouter();
  const [screen, setScreen] = useState<ConsentScreen>("role");
  const [moved, setMoved] = useState(false);
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);

  async function agree(): Promise<boolean> {
    const saved = await recordConsent();
    if (saved) router.replace(next);
    return saved;
  }

  return (
    <FlowShell
      closeHref="/home"
      closeLabel="Close without uploading"
      progress={{
        value: screen === "role" ? 0 : 1,
        max: 2,
        label: "Before you upload",
      }}
      footer={<div ref={setFooter} className="contents" />}
    >
      <FooterSlotProvider value={footer}>
        <p className="mb-6 rounded-2xl bg-sky-tint px-4 py-3 text-[15px] font-semibold text-sky-ink">
          We&apos;ve changed how we explain what happens to your photos and
          videos. Read it and agree again before your next upload.
        </p>
        <ConsentStep
          screen={screen}
          onScreen={(next) => {
            setMoved(true);
            setScreen(next);
          }}
          onAgree={agree}
          focusOnMount={moved}
        />
      </FooterSlotProvider>
    </FlowShell>
  );
}
