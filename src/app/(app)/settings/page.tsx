import { Mail, PawPrint } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { AccountCard } from "@/components/settings/account-card";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { PushSettings } from "@/components/settings/push-settings";
import { Page } from "@/components/shell/page";
import { Row, RowGroup } from "@/components/ui/row";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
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
      <div>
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
  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
  const email = viewer.kind === "owner" ? viewer.email : null;
  const emailReady = !emailInTesting();

  return (
    <Page mood="results" title="Settings" wide>
      {/* The settings in one column; what Pawgaling is beside them from
          1024px, so the screen has no empty half. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-x-14">
        <div className="flex flex-col gap-8">
          <AccountCard viewer={viewer} />

          {pets.length > 0 && (
            <Group id="pet-avatars" title="Pet avatars">
              <RowGroup>
                {pets.map((pet) => (
                  <Row
                    key={pet.id}
                    icon={<PawPrint />}
                    tone="ube"
                    label={pet.name}
                    caption="Edit avatar"
                    href={`/settings/pets/${pet.id}/avatar`}
                  />
                ))}
              </RowGroup>
            </Group>
          )}

          <Group id="preferences" title="Preferences">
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
                // One row, one truth: while email is being set up, the row
                // says so itself rather than a notice below contradicting it.
                caption={
                  !emailReady ? (
                    <>
                      <span className="font-extrabold text-ink">
                        Still being set up.
                      </span>{" "}
                      For now, email reminders reach the Pawgaling team&apos;s
                      inbox, not yours. Turn on push to get them on this device.
                    </>
                  ) : email ? (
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
          </Group>
        </div>

        <section aria-labelledby="about" className="lg:pt-1">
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
