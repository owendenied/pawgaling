import { Mail, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { AccountCard } from "@/components/settings/account-card";
import { PetManagementList } from "@/components/settings/pet-management-list";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { PushSettings } from "@/components/settings/push-settings";
import { Page } from "@/components/shell/page";
import { Row, RowGroup } from "@/components/ui/row";
import { requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { formatAge } from "@/lib/format/dates";
import { emailInTesting } from "@/lib/notifications/email";

export const metadata: Metadata = { title: "Settings" };

/** A Duolingo-clean settings section heading above its bordered card. */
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

/**
 * Duolingo-inspired 2-column Settings screen:
 * - Left column: Your Pets (Edit avatar + safe Delete Pet), Preferences, Reminders
 * - Right rail (`340px`): Framed Account card (with Log out / Leave demo) +
 *   framed About & Privacy card with balanced edges and zero floating prose.
 */
export default async function SettingsPage() {
  const now = new Date();
  const [viewer, pets] = await Promise.all([requireViewer(), getPets()]);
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

  return (
    <Page mood="results" title="Settings" wide>
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10">
        {/* LEFT COLUMN: Pets, Preferences, Reminders */}
        <div className="flex flex-col gap-8">
          <Group
            id="your-pets"
            title="Your pets"
            note="Customize each pet's look or remove a profile."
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

        {/* RIGHT RAIL: Stacked Duolingo bordered cards (Account + About) */}
        <aside className="flex flex-col gap-5">
          <section aria-labelledby="account-heading">
            <h2 id="account-heading" className="mb-3 type-section text-ink">
              Account
            </h2>
            <AccountCard viewer={viewer} />
          </section>

          <section
            aria-labelledby="about"
            className="rounded-card border-2 border-line bg-snow p-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-ube-tint text-ube-ink">
                <ShieldCheck aria-hidden className="size-5" />
              </span>
              <h2 id="about" className="type-section text-ink">
                About Pawgaling
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed font-semibold text-ink-soft">
              Pawgaling is a companion to veterinary care, not a replacement for
              it. It helps you notice problems early, keep health records
              organized, and arrive at the vet better prepared. It doesn&apos;t
              diagnose illness, prescribe treatment, or replace checkups,
              vaccinations or medicine from your vet.
            </p>
            <div className="mt-4 border-t-2 border-line pt-3.5">
              <Link
                href="/privacy"
                className="text-sm font-extrabold tracking-[0.04em] text-sky-ink uppercase underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
              >
                Privacy notice
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </Page>
  );
}
