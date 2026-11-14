import { Info, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { AccountCard } from "@/components/settings/account-card";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { PushSettings } from "@/components/settings/push-settings";
import { Page } from "@/components/shell/page";
import { Row, RowGroup } from "@/components/ui/row";
import { requireViewer } from "@/lib/auth/viewer";
import { emailInTesting } from "@/lib/notifications/email";

export const metadata: Metadata = { title: "Settings" };

/** A group's name above its rows, and an optional line about it. */
function Group({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="px-1">
        <h2 id={id} className="type-section text-ink">
          {title}
        </h2>
        {note && <p className="mt-0.5 type-caption text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const email = viewer.kind === "owner" ? viewer.email : null;

  return (
    <Page mood="results" title="Settings">
      <div className="flex flex-col gap-8">
        <AccountCard viewer={viewer} />

        <Group id="sound-motion" title="Sound and motion">
          <RowGroup>
            <PreferenceSwitches />
          </RowGroup>
        </Group>

        <Group
          id="reminders"
          title="Reminders"
          note="For vaccines, deworming and vet visits: a week before they're due and on the day, at 9:00 AM."
        >
          <RowGroup>
            <Row
              icon={<Mail />}
              tone="sky"
              label="Email"
              caption={
                email ? (
                  <>
                    This is how reminders always reach you, at{" "}
                    <span className="break-all text-ink">{email}</span>.
                  </>
                ) : (
                  "This is how reminders always reach you."
                )
              }
            />
            <PushSettings saving={viewer.kind === "owner"} />
          </RowGroup>
          {emailInTesting() && (
            <p className="flex gap-3 rounded-2xl bg-sky-tint p-4 font-semibold text-ink">
              <Info
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-sky-ink"
              />
              <span>
                <span className="font-extrabold">
                  Email reminders are still being set up.
                </span>{" "}
                Until Pawgaling&apos;s sending address is verified, they only
                reach the Pawgaling team&apos;s inbox, not yours. Turn on push
                notifications to get reminders on this device.
              </span>
            </p>
          )}
        </Group>

        <section
          aria-labelledby="about"
          className="rounded-card border-2 border-line bg-snow p-5"
        >
          <h2 id="about" className="type-section text-ink">
            About Pawgaling
          </h2>
          <p className="mt-2 type-body">
            Pawgaling is a companion to veterinary care, not a replacement for
            it. It helps you notice problems early, keep health records
            organized, and arrive at the vet better prepared. It doesn&apos;t
            diagnose illness, prescribe treatment, or replace checkups,
            vaccinations or medicine from your vet.
          </p>
          <p className="mt-3">
            <Link
              href="/privacy"
              className="rounded-sm font-extrabold text-ube underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              Privacy notice
            </Link>
          </p>
        </section>
      </div>
    </Page>
  );
}
