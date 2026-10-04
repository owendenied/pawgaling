import type { Metadata } from "next";

import { Page } from "@/components/shell/page";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Page
      mood="results"
      title="Settings"
      description="Sound, motion and reminders."
    />
  );
}
