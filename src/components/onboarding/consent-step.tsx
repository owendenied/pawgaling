"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { StepScreen } from "./step-screen";

/**
 * The consent screen, shown before anything is uploaded. It names the
 * Gemini free-tier data terms plainly, as the privacy rules require.
 */
export function ConsentStep({ onAgree }: { onAgree: () => void }) {
  const [understandsRole, setUnderstandsRole] = useState(false);
  const [agreesToProcessing, setAgreesToProcessing] = useState(false);
  const ready = understandsRole && agreesToProcessing;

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
          <CardContent>
            Pawgaling helps you notice problems early and arrive at the vet
            prepared. It doesn&apos;t diagnose illness, prescribe treatment, or
            replace checkups, vaccines or medicine from your vet.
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
                We use Gemini&apos;s free tier. On the free tier, Google may use
                what you send to improve its products, and people at Google may
                read it.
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
          <CardContent>
            We only collect what the app needs, under the Data Privacy Act of
            2012 (RA 10173). You can delete any pet, photo or video, or your
            whole account, at any time.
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
          I agree that my pet&apos;s photos, videos and voice notes are
          processed by Google&apos;s Gemini API as described above.
        </label>
      </fieldset>

      <Button
        size="lg"
        className="mt-6 w-full"
        disabled={!ready}
        onClick={onAgree}
        aria-describedby="consent-hint"
      >
        Continue
      </Button>
      <p
        id="consent-hint"
        className="mt-2 text-center text-sm text-muted-foreground"
      >
        {ready ? "Next: add your pet." : "Check both boxes to continue."}
      </p>
    </StepScreen>
  );
}
