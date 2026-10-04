import type { Metadata } from "next";

import { Page } from "@/components/shell/page";

export const metadata: Metadata = { title: "Recovery plan" };

export default function RecoveryPage() {
  return (
    <Page
      mood="petWorld"
      title="Recovery plan"
      description="Check-ins, medicine reminders and progress, until your pet is well again."
    />
  );
}
