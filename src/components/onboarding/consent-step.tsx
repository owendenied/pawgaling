"use client";

import {
  CircleAlert,
  Eye,
  ScanEye,
  ShieldCheck,
  Siren,
  Stethoscope,
  UserRoundX,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { PawLoader } from "@/components/design/paw-loader";
import { useLambing } from "@/components/lambing/look-context";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { OptionCard } from "@/components/ui/option-card";
import { Row, RowGroup } from "@/components/ui/row";
import { GEMINI_TERMS_URL } from "@/lib/privacy";
import { cn } from "@/lib/utils";

import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

/** The two consent screens: what Pawgaling is, then what happens to data. */
export type ConsentScreen = "role" | "data";

// Opens in a new tab: following a link here would otherwise lose the
// owner's progress through onboarding, which lives in the page.
function NewTabLink({ href, children }: { href: string; children: ReactNode }) {
  const lambing = useLambing() !== null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "rounded-sm font-extrabold underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
        lambing
          ? "text-ube-ink decoration-ube-tint-edge decoration-2"
          : "text-ube",
      )}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

// The consent sentences are set in body weight inside a Row, whose label
// is otherwise bold: these are sentences to read, not labels to scan.
function Point({ children }: { children: ReactNode }) {
  return (
    <span className="block text-base leading-normal font-medium text-ink-soft">
      {children}
    </span>
  );
}

const TILE = {
  ube: "bg-ube-tint text-ube-ink",
  mango: "bg-mango-tint text-mango-ink",
  papaya: "bg-papaya-tint text-papaya-ink",
  calamansi: "bg-calamansi-tint text-calamansi-ink",
  danger: "bg-gumamela-tint text-gumamela-edge",
} as const;

/** The new look's point: a tinted icon tile beside a sentence to read. */
function LambingPoint({
  tone,
  icon,
  children,
}: {
  tone: keyof typeof TILE;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3.5 text-[15.5px] leading-normal text-ink-soft">
      <span
        aria-hidden
        className={cn(
          "flex size-[42px] shrink-0 items-center justify-center rounded-[13px] [&>svg]:size-[19px]",
          TILE[tone],
        )}
      >
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

/**
 * Consent, shown before anything is uploaded, as two screens so each
 * agreement sits under the text it refers to: first what Pawgaling is
 * (and isn't), then what happens to photos and data, naming the Gemini
 * free-tier terms plainly as the privacy rules require. The wording is
 * versioned by CONSENT_VERSION, so only the layout may change here.
 *
 * The flow says which screen shows; the ticks live here, so going back
 * to the first screen keeps them. `onAgree` may save the consent first:
 * it can return a promise of whether that worked, and the screen waits.
 */
export function ConsentStep({
  screen,
  onScreen,
  onBack,
  onAgree,
  focusOnMount = true,
}: {
  screen: ConsentScreen;
  onScreen: (screen: ConsentScreen) => void;
  /** Back from the first screen, to the step before the agreements. */
  onBack?: () => void;
  onAgree: () => void | Promise<boolean>;
  focusOnMount?: boolean;
}) {
  const [understandsRole, setUnderstandsRole] = useState(false);
  const [agreesToProcessing, setAgreesToProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // The new look goes back with the header's chevron, not a footer button.
  const lambing = useLambing() !== null;

  async function agree() {
    // The button stays ube while saving, to show the loader, so a second
    // press is stopped here instead.
    if (saving) return;
    setSaving(true);
    setFailed(false);
    const saved = await Promise.resolve(onAgree()).catch(() => false);
    if (saved === false) {
      setFailed(true);
      setSaving(false);
    }
  }

  if (screen === "role") {
    return (
      <>
        <FlowQuestion
          stepKey="role"
          title="A companion, not a vet"
          focusOnMount={focusOnMount}
        >
          {lambing ? (
            <ul className="-mt-1.5 grid gap-3.5">
              <LambingPoint tone="ube" icon={<Stethoscope />}>
                Pawgaling helps you notice problems early and arrive at the vet
                prepared. It doesn&apos;t diagnose illness, prescribe treatment,
                or replace checkups, vaccines or medicine from your vet.
              </LambingPoint>
              <LambingPoint tone="danger" icon={<Siren />}>
                <strong className="font-extrabold text-ink">
                  If your pet seems to be in danger, go to a vet now.
                </strong>{" "}
                Don&apos;t wait for the app.
              </LambingPoint>
            </ul>
          ) : (
            <div className="flex flex-col gap-4 text-[19px] leading-[1.45] font-semibold text-ink-soft md:text-[21px]">
              <p>
                Pawgaling helps you notice problems early and arrive at the vet
                prepared. It doesn&apos;t diagnose illness, prescribe treatment,
                or replace checkups, vaccines or medicine from your vet.
              </p>
              <p className="font-extrabold text-ink">
                If your pet seems to be in danger, go to a vet now. Don&apos;t
                wait for the app.
              </p>
            </div>
          )}
          <OptionCard
            name="understands-role"
            checked={understandsRole}
            onChange={setUnderstandsRole}
            label="I understand Pawgaling supports, but does not replace, my veterinarian."
            className={lambing ? undefined : "mt-2"}
          />
        </FlowQuestion>
        <StepFooter>
          {onBack && !lambing && (
            <Button
              variant="secondary"
              size="lg"
              className={FOOTER_BUTTON}
              onClick={onBack}
            >
              Back
            </Button>
          )}
          <Button
            size="lg"
            className={FOOTER_PRIMARY}
            disabled={!understandsRole}
            onClick={() => onScreen("data")}
          >
            Continue
          </Button>
        </StepFooter>
      </>
    );
  }

  return (
    <>
      <FlowQuestion
        stepKey="data"
        title="Your photos and your data"
        focusOnMount={focusOnMount}
      >
        {lambing ? (
          <ul className="-mt-1.5 grid gap-3.5">
            <LambingPoint tone="ube" icon={<ScanEye />}>
              They&apos;re processed by Google&apos;s Gemini API to draw your
              pet&apos;s avatar, check symptoms and read vaccine cards. So are
              the questions you type or say about your pet, with its checks,
              recovery plan and records, to answer them.
            </LambingPoint>
            <LambingPoint tone="mango" icon={<Eye />}>
              We use Gemini&apos;s free tier. Under{" "}
              <NewTabLink href={GEMINI_TERMS_URL}>
                Google&apos;s free-tier terms
              </NewTabLink>
              , Google may use what you send to improve its products, and people
              at Google may read it.
            </LambingPoint>
            <LambingPoint tone="papaya" icon={<UserRoundX />}>
              So keep people&apos;s faces out of photos and videos, crop names
              and addresses off vaccine cards, and leave them out of your
              questions. You can always type instead of recording.
            </LambingPoint>
            <LambingPoint tone="calamansi" icon={<ShieldCheck />}>
              Before anything leaves your phone, we remove the location and
              other hidden details from photos and videos. Everything is kept in
              private storage. A question you say aloud is kept as words: the
              recording is deleted once it&apos;s answered.
            </LambingPoint>
          </ul>
        ) : (
          <RowGroup>
            <Row
              tone="sky"
              icon={<ScanEye />}
              className="items-start"
              label={
                <Point>
                  They&apos;re processed by Google&apos;s Gemini API to draw
                  your pet&apos;s avatar, check symptoms and read vaccine cards.
                  So are the questions you type or say about your pet, with its
                  checks, recovery plan and records, to answer them.
                </Point>
              }
            />
            <Row
              tone="mango"
              icon={<Eye />}
              className="items-start"
              label={
                <Point>
                  We use Gemini&apos;s free tier. Under{" "}
                  <NewTabLink href={GEMINI_TERMS_URL}>
                    Google&apos;s free-tier terms
                  </NewTabLink>
                  , Google may use what you send to improve its products, and
                  people at Google may read it.
                </Point>
              }
            />
            <Row
              tone="papaya"
              icon={<UserRoundX />}
              className="items-start"
              label={
                <Point>
                  So keep people&apos;s faces out of photos and videos, crop
                  names and addresses off vaccine cards, and leave them out of
                  your questions. You can always type instead of recording.
                </Point>
              }
            />
            <Row
              tone="calamansi"
              icon={<ShieldCheck />}
              className="items-start"
              label={
                <Point>
                  Before anything leaves your phone, we remove the location and
                  other hidden details from photos and videos. Everything is
                  kept in private storage. A question you say aloud is kept as
                  words: the recording is deleted once it&apos;s answered.
                </Point>
              }
            />
          </RowGroup>
        )}

        <section aria-labelledby="your-choices" className="flex flex-col gap-2">
          <h2
            id="your-choices"
            className={
              lambing
                ? "font-heading text-[18px] font-semibold text-ink"
                : "type-section text-ink"
            }
          >
            Your choices
          </h2>
          <p
            className={
              lambing
                ? "text-[15.5px] leading-normal text-ink-soft"
                : "type-body"
            }
          >
            We only collect what the app needs, following the Data Privacy Act
            of 2012 (RA 10173). You can delete any pet, photo or video, or your
            whole account, at any time. Deleting removes your data from
            Pawgaling, but not copies Google may have kept under its free-tier
            terms.
          </p>
          <p className={lambing ? "text-[15px]" : "type-body"}>
            <NewTabLink href="/privacy">Read the privacy notice</NewTabLink>
          </p>
        </section>

        <OptionCard
          name="agrees-to-processing"
          checked={agreesToProcessing}
          onChange={setAgreesToProcessing}
          label="I'm 18 or older (or have a parent's or guardian's permission), and I agree that my pet's photos, videos and voice notes, and the questions I ask about my pet, are processed by Google's Gemini API as described above."
        />

        {failed && (
          <p role="alert" className="flex gap-2 font-semibold text-ink">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            We couldn&apos;t save that. Check your connection and try again.
          </p>
        )}
      </FlowQuestion>
      <StepFooter>
        {!lambing && (
          <Button
            variant="secondary"
            size="lg"
            className={FOOTER_BUTTON}
            disabled={saving}
            onClick={() => onScreen("role")}
          >
            Back
          </Button>
        )}
        <Button
          size="lg"
          className={FOOTER_PRIMARY}
          disabled={!agreesToProcessing}
          aria-busy={saving}
          onClick={() => void agree()}
        >
          {saving ? <PawLoader tone="white" label="Saving…" /> : "Continue"}
        </Button>
      </StepFooter>
    </>
  );
}
