"use client";

import { Check, Copy, Link2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import {
  revokeSummaryLink,
  shareSummary,
} from "@/app/(app)/summary/[id]/actions";
import { FieldProblem } from "@/components/records/record-fields";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import type { SummaryLinkInfo } from "@/lib/data/summary";
import type { QrCode } from "@/lib/summary/qr";
import { formatFullDateAndTime } from "@/lib/format/dates";

const DAYS_OPTIONS = [
  { value: 1, label: "1 day" },
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
] as const;

/**
 * The share link as a QR code, so the vet can open it by pointing their
 * phone's camera at the owner's screen. Black on white, crisp edges and a
 * quiet zone, since a scanner needs all three. Drawn from the server's
 * path data, so no QR library ships to the browser.
 */
function LinkQr({ qr }: { qr: QrCode }) {
  return (
    <figure className="mt-2 flex flex-col items-start gap-2">
      <svg
        viewBox={`0 0 ${qr.size} ${qr.size}`}
        role="img"
        aria-label="QR code of the share link"
        shapeRendering="crispEdges"
        className="size-48 rounded-xl bg-white"
      >
        <path d={qr.path} className="fill-black" />
      </svg>
      <figcaption className="text-muted">
        At the clinic, your vet can scan this with their phone camera to open
        the summary.
      </figcaption>
    </figure>
  );
}

function RevokeButton({ link }: { link: SummaryLinkInfo }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <AlertDialog onOpenChange={() => setFailed(false)}>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        Stop sharing
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Stop sharing this link?</AlertDialogTitle>
          <AlertDialogDescription>
            The link made {formatFullDateAndTime(link.createdAt)} stops opening
            straight away, for anyone who has it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed && (
          <FieldProblem>
            We couldn&apos;t turn it off. Check your connection and try again.
          </FieldProblem>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep sharing</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                if (!(await revokeSummaryLink(link.id))) setFailed(true);
              })
            }
          >
            {pending ? "Stopping…" : "Stop sharing"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * Sharing the summary with the vet: a link that opens it without an
 * account, frozen as it is now, working for 7 days unless the owner picks
 * otherwise. The link is shown once, since only its hash is kept; open
 * links can be turned off.
 */
export function SharePanel({
  summaryId,
  links,
  saving,
}: {
  /** The summary page's id. */
  summaryId: string;
  links: readonly SummaryLinkInfo[];
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
}) {
  const [days, setDays] = useState<1 | 7 | 30>(7);
  const [made, setMade] = useState<{
    url: string;
    expiresAt: string;
    qr: QrCode;
  } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!saving) {
    return (
      <p className="text-muted">
        In the demo, summaries can&apos;t be shared.{" "}
        <Link
          href="/sign-up"
          className="font-extrabold text-ube underline underline-offset-4"
        >
          Create an account
        </Link>{" "}
        to send one to your vet.
      </p>
    );
  }

  function share() {
    setProblem(null);
    setCopied(false);
    startTransition(async () => {
      const result = await shareSummary({ id: summaryId, days });
      if ("error" in result) {
        setProblem(result.error);
        return;
      }
      setMade(result);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="flex gap-3 rounded-2xl bg-secondary p-4">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
        <span>
          Anyone with the link sees this summary as it is now: your pet&apos;s
          details, checks, recovery and records. It doesn&apos;t show your name,
          email, photos or videos.
        </span>
      </p>
      <ChoicePills
        legend="The link works for"
        name="share-days"
        options={DAYS_OPTIONS}
        value={days}
        onChange={setDays}
      />
      <Button
        variant="secondary"
        className="self-start"
        disabled={pending}
        onClick={share}
      >
        <Link2 aria-hidden />
        {pending ? "Making the link…" : "Make a share link"}
      </Button>
      {problem && <FieldProblem>{problem}</FieldProblem>}
      {made && (
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-border p-4">
          <label className="flex flex-col gap-2 font-extrabold">
            Your link
            <input
              readOnly
              value={made.url}
              onFocus={(event) => event.target.select()}
              className="h-12 rounded-xl border-2 border-input bg-card px-4 font-normal"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(made.url);
                  setCopied(true);
                } catch {
                  // Clipboard access can be denied on some browsers; the
                  // read-only input above stays selectable for manual copy.
                }
              }}
            >
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
            </Button>
            <span className="text-muted">
              Works until {formatFullDateAndTime(made.expiresAt)}. Copy it now:
              it won&apos;t be shown again.
            </span>
          </div>
          <LinkQr qr={made.qr} />
        </div>
      )}
      {links.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-extrabold">Open links</h3>
          <ul className="flex flex-col gap-2">
            {links.map((link) => (
              <li
                key={link.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border p-3"
              >
                <span>
                  Made {formatFullDateAndTime(link.createdAt)}, works until{" "}
                  {formatFullDateAndTime(link.expiresAt)}
                </span>
                <RevokeButton link={link} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-sm text-muted">
        Prefer a file? <span className="font-extrabold">Download PDF</span>{" "}
        above, and send it however you like.
      </p>
    </div>
  );
}
