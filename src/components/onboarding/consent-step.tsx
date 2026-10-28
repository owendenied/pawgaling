"use client";

import { CircleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GEMINI_TERMS_URL } from "@/lib/privacy";

import { StepScreen } from "./step-screen";

// Opens in a new tab: following a link here would otherwise lose the
// owner's progress through onboarding, which lives in the page.
function NewTabLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-extrabold text-ube underline underline-offset-4"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/**
 * The consent screen, shown before anything is uploaded. It names the
 * Gemini free-tier data terms plainly, as the privacy rules require.
 *
 * `onAgree` may save the consent first: it can return a promise of
 * whether that worked, and the screen waits for it.
 */
export function ConsentStep({
  onAgree,
}: {
  onAgree: () => void | Promise<boolean>;
}) {
  const [understandsRole, setUnderstandsRole] = useState(false);
  const [agreesToProcessing, setAgreesToProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = understandsRole && agreesToProcessing && !saving;

  async function agree() {
    setSaving(true);
    setFailed(false);
    const saved = await Promise.resolve(onAgree()).catch(() => false);
    if (saved === false) {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <StepScreen mood="results" title="Before we start" focusOnMount={false}>
      <p className="mt-2 text-lg text-muted-foreground">
        What Pawgaling is, and what happens to what you share.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>A companion, not a vet</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p>
              Pawgaling helps you notice problems early and arrive at the vet
              prepared. It doesn&apos;t diagnose illness, prescribe treatment,
              or replace checkups, vaccines or medicine from your vet.
            </p>
            <p className="font-extrabold">
              If your pet seems to be in danger, go to a vet now. Don&apos;t
              wait for the app.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Your photos, videos and voice notes</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>
                They&apos;re processed by Google&apos;s Gemini API to draw your
                pet&apos;s avatar, check symptoms and read vaccine cards.
              </li>
              <li>
                We use Gemini&apos;s free tier. Under{" "}
                <NewTabLink href={GEMINI_TERMS_URL}>
                  Google&apos;s free-tier terms
                </NewTabLink>
                , Google may use what you send to improve its products, and
                people at Google may read it.
              </li>
              <li>
                So keep people&apos;s faces out of photos and videos, and crop
                names and addresses off vaccine cards. You can always type
                instead of recording a voice note.
              </li>
              <li>
                Before anything leaves your phone, we remove the location and
                other hidden details from photos and videos. Everything is kept
                in private storage.
              </li>
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Your choices</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p>
              We only collect what the app needs, following the Data Privacy Act
              of 2012 (RA 10173). You can delete any pet, photo or video, or
              your whole account, at any time. Deleting removes your data from
              Pawgaling, but not copies Google may have kept under its free-tier
              terms.
            </p>
            <p>
              <NewTabLink href="/privacy">Read the privacy notice</NewTabLink>
            </p>
          </CardContent>
        </Card>
      </div>

      <fieldset className="mt-6 flex flex-col gap-4">
        <legend className="sr-only">Agreements</legend>
        <label className="flex gap-3 text-lg">
          <input
            type="checkbox"
            checked={understandsRole}
            onChange={(event) => setUnderstandsRole(event.target.checked)}
            className="mt-1 size-6 shrink-0 accent-ube"
          />
          I understand Pawgaling supports, but does not replace, my
          veterinarian.
        </label>
        <label className="flex gap-3 text-lg">
          <input
            type="checkbox"
            checked={agreesToProcessing}
            onChange={(event) => setAgreesToProcessing(event.target.checked)}
            className="mt-1 size-6 shrink-0 accent-ube"
          />
          I&apos;m 18 or older (or have a parent&apos;s or guardian&apos;s
          permission), and I agree that my pet&apos;s photos, videos and voice
          notes are processed by Google&apos;s Gemini API as described above.
        </label>
      </fieldset>

      {failed && (
        <p role="alert" className="mt-6 flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          We couldn&apos;t save that. Check your connection and try again.
        </p>
      )}
      <Button
        size="lg"
        className="mt-6 w-full"
        disabled={!ready}
        onClick={() => void agree()}
        aria-describedby="consent-hint"
      >
        {saving ? "Saving…" : "Continue"}
      </Button>
      <p
        id="consent-hint"
        className="mt-2 text-center text-sm text-muted-foreground"
      >
        {understandsRole && agreesToProcessing
          ? "Next: add your pet."
          : "Check both boxes to continue."}
      </p>
    </StepScreen>
  );
}
