import { Info, Mail, Share, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AccountCard } from "@/components/settings/account-card";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { Page } from "@/components/shell/page";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireViewer } from "@/lib/auth/viewer";
import { emailInTesting } from "@/lib/notifications/email";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const email = viewer.kind === "owner" ? viewer.email : null;

  return (
    <Page
      mood="results"
      title="Settings"
      description="Your account, sound, motion and reminders."
    >
      <div className="flex flex-col gap-6">
        <AccountCard viewer={viewer} />

        <Card>
          <CardHeader>
            <CardTitle>Sound and motion</CardTitle>
          </CardHeader>
          <CardContent>
            <PreferenceSwitches />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reminders</CardTitle>
            <CardDescription>
              For vaccines, deworming and vet visits: a week before they&apos;re
              due and on the day, at 9:00 AM.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="flex gap-3">
              <Mail aria-hidden className="mt-1 size-5 shrink-0" />
              <span>
                <span className="font-extrabold">Email</span> is how reminders
                always reach you
                {email ? (
                  <>
                    , at <span className="font-extrabold">{email}</span>.
                  </>
                ) : (
                  "."
                )}
              </span>
            </p>
            {emailInTesting() && (
              <p className="flex gap-3 rounded-2xl bg-secondary p-4">
                <Info aria-hidden className="mt-1 size-5 shrink-0" />
                <span>
                  <span className="font-extrabold">
                    Email reminders are still being set up.
                  </span>{" "}
                  Until Pawgaling&apos;s sending address is verified, they only
                  reach the Pawgaling team&apos;s inbox, not yours.
                </span>
              </p>
            )}
            <p className="flex gap-3">
              <Smartphone aria-hidden className="mt-1 size-5 shrink-0" />
              <span>
                <span className="font-extrabold">Push notifications</span> can
                come too, on phones that allow them.
              </span>
            </p>
            <p className="flex gap-3 rounded-2xl bg-secondary p-4">
              <Share aria-hidden className="mt-1 size-5 shrink-0" />
              <span>
                <span className="font-extrabold">On iPhone,</span> add Pawgaling
                to your Home Screen first: tap Share, then Add to Home Screen.
                Push notifications only work from there.
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About Pawgaling</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            Pawgaling is a companion to veterinary care, not a replacement for
            it. It helps you notice problems early, keep health records
            organized, and arrive at the vet better prepared. It doesn&apos;t
            diagnose illness, prescribe treatment, or replace checkups,
            vaccinations or medicine from your vet.
            <p className="mt-3">
              <Link
                href="/privacy"
                className="font-extrabold text-ube underline underline-offset-4"
              >
                Privacy notice
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
