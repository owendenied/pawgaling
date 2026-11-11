import { Info, Mail, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AccountCard } from "@/components/settings/account-card";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { PushSettings } from "@/components/settings/push-settings";
import { Page } from "@/components/shell/page";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { emailInTesting } from "@/lib/notifications/email";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
  const email = viewer.kind === "owner" ? viewer.email : null;

  return (
    <Page
      mood="results"
      title="Settings"
      description="Your account, sound, motion and reminders."
    >
      <div className="flex flex-col gap-6">
        <AccountCard viewer={viewer} />

        {pets.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Pet avatars</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-divider">
                {pets.map((pet) => (
                  <li
                    key={pet.id}
                    className="flex min-h-14 items-center justify-between gap-4 py-2"
                  >
                    <span className="min-w-0 font-extrabold break-words">
                      {pet.name}
                    </span>
                    <Link
                      href={`/settings/pets/${pet.id}/avatar`}
                      aria-label={`Edit ${pet.name}'s avatar`}
                      className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 font-extrabold text-ube underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube"
                    >
                      Edit avatar
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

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
                  reach the Pawgaling team&apos;s inbox, not yours. Turn on push
                  notifications to get reminders on this device.
                </span>
              </p>
            )}
            <div className="flex gap-3">
              <Smartphone aria-hidden className="mt-4 size-5 shrink-0" />
              <div className="flex-1">
                <PushSettings saving={viewer.kind === "owner"} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About Pawgaling</CardTitle>
          </CardHeader>
          <CardContent className="text-muted">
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
