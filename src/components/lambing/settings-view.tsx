import { LogOut, Send } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  PetManagementList,
  type ManagedPet,
} from "@/components/settings/pet-management-list";
import { PreferenceSwitches } from "@/components/settings/preference-switches";
import { PushSettings } from "@/components/settings/push-settings";
import { Page } from "@/components/shell/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import type { Viewer } from "@/lib/auth/access";
import { deleteAccount, leaveDemo, signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import { PANEL_SECTION } from "./panel";
import { ROW_GROUP, RowItem, Tile } from "./rows";

const NOTE = "mt-1.5 text-[14px] leading-[1.45] font-bold text-paper-muted";

function Section({
  id,
  title,
  note,
  first = false,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={first ? undefined : "mt-7"}>
      <h2 id={id} className={PANEL_SECTION}>
        {title}
      </h2>
      {note && <p className={NOTE}>{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Who is signed in and the way out; the demo's way to keep anything. */
function Account({ viewer }: { viewer: Viewer }) {
  if (viewer.kind === "demo") {
    if (viewer.reason === "no-backend") return null;
    return (
      <section aria-labelledby="account">
        <h2 id="account" className={PANEL_SECTION}>
          Sample pets
        </h2>
        <p className={NOTE}>
          You&apos;re trying Pawgaling with sample pets. Nothing you do here is
          saved.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <Link href="/sign-up" className={buttonVariants()}>
            Create an account
          </Link>
          <form action={leaveDemo} className="contents">
            <Button type="submit" variant="secondary">
              Leave the demo
            </Button>
          </form>
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="account">
      <h2 id="account" className="sr-only">
        Account
      </h2>
      {viewer.email && (
        <p className="mb-3 text-[14px] font-bold text-paper-muted">
          Signed in as{" "}
          <span className="break-all text-ink">{viewer.email}</span>
        </p>
      )}
      <form action={signOut}>
        <Button type="submit" variant="outline" className="w-full">
          <LogOut aria-hidden className="size-[19px]" />
          Sign out
        </Button>
      </form>
      <p className={cn(NOTE, "mt-6")}>
        Deleting your account removes your pets, checks, recovery plans, records
        and every photo, video and voice note you shared.
      </p>
      <ConfirmDeleteButton
        className="mt-3"
        label="Delete account"
        title="Delete your account?"
        description="Everything goes for good: your pets, their checks, recovery plans, records, reminders, vet summary links, and every photo, video and voice note you shared. This can't be undone."
        confirmLabel="Delete my account"
        action={deleteAccount}
      />
    </section>
  );
}

/**
 * Settings in the new look: the owner's pets (details, look, removing
 * one), preferences, reminders, what Pawgaling is (and isn't), then the
 * account under a hairline. One column in the panel, in the panel's row
 * language.
 */
export function SettingsView({
  viewer,
  pets,
  emailReady,
}: {
  viewer: Viewer;
  pets: readonly ManagedPet[];
  /** False while email only reaches the team. */
  emailReady: boolean;
}) {
  const owner = viewer.kind === "owner";
  const email = owner ? viewer.email : null;
  return (
    <Page mood="results" title="Settings">
      <Section id="your-pets" title="Your pets" first>
        <PetManagementList pets={pets} saving={owner} />
      </Section>

      <Section id="preferences" title="Preferences">
        <div className={ROW_GROUP}>
          <PreferenceSwitches />
        </div>
      </Section>

      <Section
        id="reminders"
        title="Reminders"
        note="A week before vaccines, deworming and vet visits are due, and on the day, at 9:00 AM."
      >
        <div className={ROW_GROUP}>
          <RowItem
            as="div"
            tile={
              <Tile>
                <Send />
              </Tile>
            }
            title="Email"
            detail={
              !emailReady ? (
                // Until sending is verified, push is the way in.
                "For now, reminders come as notifications on this device. Turn on push below."
              ) : email ? (
                <>
                  Always on, to <span className="break-all">{email}</span>
                </>
              ) : (
                "Always on, to the address you sign in with"
              )
            }
          />
          <PushSettings saving={owner} emailReady={emailReady} />
        </div>
      </Section>

      <Section id="about" title="About Pawgaling">
        <p className="-mt-1 type-body">
          Pawgaling is a companion to veterinary care, not a replacement for it.
          It helps you notice problems early, keep health records organized, and
          arrive at the vet better prepared. It doesn&apos;t diagnose illness,
          prescribe treatment, or replace checkups, vaccinations or medicine
          from your vet.
        </p>
        <Link
          href="/privacy"
          className="mt-2.5 inline-block rounded-md text-[14px] font-extrabold text-ube-ink underline decoration-ube-tint-edge decoration-2 underline-offset-4 outline-hidden hover:decoration-ube-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Privacy notice
        </Link>
      </Section>

      {!(viewer.kind === "demo" && viewer.reason === "no-backend") && (
        <div className="mt-8 border-t-[1.5px] border-paper-line pt-8">
          <Account viewer={viewer} />
        </div>
      )}
    </Page>
  );
}
