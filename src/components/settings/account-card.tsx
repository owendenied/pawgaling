import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Viewer } from "@/lib/auth/access";
import { leaveDemo, signOut } from "@/lib/auth/actions";

/**
 * Who is signed in, with a way out: sign out for owners, leave for the
 * demo. Nothing shows when the app has no accounts at all.
 */
export function AccountCard({ viewer }: { viewer: Viewer }) {
  if (viewer.kind === "demo" && viewer.reason === "no-backend") return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        {viewer.kind === "owner" ? (
          <>
            {viewer.email && (
              <p>
                Signed in as{" "}
                <span className="font-extrabold">{viewer.email}</span>
              </p>
            )}
            <form action={signOut}>
              <Button type="submit" variant="secondary">
                Sign out
              </Button>
            </form>
          </>
        ) : (
          <>
            <p>
              You&apos;re trying Pawgaling with sample pets. Nothing you do here
              is saved.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-up" className={buttonVariants()}>
                Create an account
              </Link>
              <form action={leaveDemo}>
                <Button type="submit" variant="secondary">
                  Leave the demo
                </Button>
              </form>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
