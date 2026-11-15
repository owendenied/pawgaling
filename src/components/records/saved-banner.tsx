"use client";

import { useEffect, useState } from "react";

import { ConfirmBanner } from "@/components/ui/confirm-banner";

const SHOWN_MS = 2400;

/**
 * The "Saved!" confirmation after a record form or a card scan sends the
 * owner back to Records. The server adds `done` to the address; this
 * shows the banner for a moment and takes `done` back out of the address
 * straight away, so a reload or a shared link doesn't confirm again.
 */
export function SavedBanner({ message }: { message: string | null }) {
  const [shown, setShown] = useState(message);

  useEffect(() => {
    if (!message) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("done");
    window.history.replaceState(null, "", url);
    const timer = window.setTimeout(() => setShown(null), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [message]);

  return <ConfirmBanner message={shown} />;
}
