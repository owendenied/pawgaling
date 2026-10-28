"use client";

import { Page } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

/**
 * Shown inside the app shell when a screen can't load, e.g. when the
 * database doesn't answer. Next.js keeps the details in the server logs;
 * "Try again" fetches the screen again.
 */
export default function AppError({ retry }: { retry: () => void }) {
  return (
    <Page mood="results" title="This screen didn't load">
      <p className="text-lg">
        Check your connection, then try again. If it keeps happening, wait a few
        minutes.
      </p>
      <Button size="lg" className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </Page>
  );
}
