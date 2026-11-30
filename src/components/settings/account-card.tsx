import Link from "next/link";

import { MeIcon } from "@/components/icons/place-icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { Row, RowGroup } from "@/components/ui/row";
import type { Viewer } from "@/lib/auth/access";
import { deleteAccount, leaveDemo, signOut } from "@/lib/auth/actions";

/**
 * Who is signed in, with a way out: sign out or delete the account for
 * owners, leave for the demo. A row group like the rest of Settings.
 * Nothing shows when the app has no accounts at all.
 */
export function AccountCard({ viewer }: { viewer: Viewer }) {
  if (viewer.kind === "demo" && viewer.reason === "no-backend") return null;

  if (viewer.kind === "owner") {
    return (
      <RowGroup>
        <Row
          icon={<MeIcon />}
          label="Signed in"
          caption={
            viewer.email && <span className="break-all">{viewer.email}</span>
          }
          trailing={
            <form action={signOut}>
              <Button type="submit" variant="secondary" size="sm">
                Sign out
              </Button>
            </form>
          }
        />
        {/* Below the row, not beside it: the caption needs the width. */}
        <div className="flex flex-col gap-3 px-4 py-4">
          <p className="type-caption text-muted">
            Deleting your account removes your pets, checks, recovery plans,
            records and every photo, video and voice note you shared.
          </p>
          <ConfirmDeleteButton
            label="Delete account"
            title="Delete your account?"
            description="Everything goes for good: your pets, their checks, recovery plans, records, reminders, vet summary links, and every photo, video and voice note you shared. This can't be undone."
            confirmLabel="Delete my account"
            action={deleteAccount}
          />
        </div>
      </RowGroup>
    );
  }

  // The demo: the one place in Settings with a main action, since making
  // an account is what keeps anything.
  return (
    <RowGroup>
      <Row
        icon={<MeIcon />}
        label="Sample pets"
        caption="You're trying Pawgaling with sample pets. Nothing you do here is saved."
      />
      {/* Stacked: side by side they don't fit the 340px side panel. */}
      <div className="flex flex-col gap-3 px-4 py-4">
        <Link href="/sign-up" className={buttonVariants()}>
          Create an account
        </Link>
        <form action={leaveDemo} className="contents">
          <Button type="submit" variant="secondary">
            Leave the demo
          </Button>
        </form>
      </div>
    </RowGroup>
  );
}
