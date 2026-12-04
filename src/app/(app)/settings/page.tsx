import { Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { SettingsView } from "@/components/lambing/settings-view";
import { AccountCard } from "@/components/settings/account-card";
import { PetManagementList } from "@/components/settings/pet-management-list";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { PushSettings } from "@/components/settings/push-settings";
import { Page } from "@/components/shell/page";
import { Row, RowGroup } from "@/components/ui/row";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { getLook } from "@/lib/design/get-look";
import { formatAge } from "@/lib/format/dates";
import { emailInTesting } from "@/lib/notifications/email";

export const metadata: Metadata = { title: "Settings" };

/** A settings section: its heading, an optional line, then its rows. */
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

/**
 * Settings: the owner's pets (their look, or removing one), preferences
 * and reminders in the main column; the account and what Pawgaling is
 * (and isn't) beside them from 1024px, below them on phones.
 */
export default async function SettingsPage() {
  const now = new Date();
  const [viewer, pets, look] = await Promise.all([
    requireViewer(),
    getPets(),
    getLook(),
  ]);
  const photoUrls = await getPetPhotoUrls(pets);
  const email = viewer.kind === "owner" ? viewer.email : null;
  const emailReady = !emailInTesting();

  const managedPets = pets.map((pet) => ({
    id: pet.id,
    name: pet.name,
    subtitle: `${pet.breed} · ${formatAge(pet.birthDate, now)}`,
    species: pet.species,
    coat: pet.traits.coatPrimary,
    photoUrl: photoUrls[pet.id],
    traits: { species: pet.species, ...pet.traits },
  }));

  if (look === "lambing")
    return (
      <SettingsView
        viewer={viewer}
        pets={managedPets}
        emailReady={emailReady}
      />
    );

  return (
    <Page mood="results" title="Settings" wide>
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10">
        {/* LEFT COLUMN: Pets, Preferences, Reminders */}
        <div className="flex flex-col gap-8">
          <Group
            id="your-pets"
            title="Your pets"
            note="Change each pet's details or look, or remove a profile."
          >
            <PetManagementList
              pets={managedPets}
              saving={viewer.kind === "owner"}
            />
          </Group>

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
                caption={
                  !emailReady ? (
                    // Honest about the state of email without alarming:
                    // until sending is verified, push is the way in.
                    "For now, reminders come as notifications on this device. Turn on push below."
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
              <PushSettings
                saving={viewer.kind === "owner"}
                emailReady={emailReady}
              />
            </RowGroup>
          </Group>
        </div>

        <aside className="flex flex-col gap-8">
          {/* A copy of the app with no accounts has nothing to show here. */}
          {!(viewer.kind === "demo" && viewer.reason === "no-backend") && (
            <section aria-labelledby="account-heading">
              <h2
                id="account-heading"
                className="mb-3 px-1 type-section text-ink"
              >
                Account
              </h2>
              <AccountCard viewer={viewer} />
            </section>
          )}

          <section aria-labelledby="about" className="surface p-5">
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
            <Link
              href="/privacy"
              className="mt-3 inline-block rounded-lg py-1 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              Privacy notice
            </Link>
          </section>
        </aside>
      </div>
    </Page>
  );
}
