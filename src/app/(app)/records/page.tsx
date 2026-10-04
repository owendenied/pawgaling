import type { Metadata } from "next";

import { Page } from "@/components/shell/page";

export const metadata: Metadata = { title: "Records" };

export default function RecordsPage() {
  return (
    <Page
      mood="results"
      title="Records and reminders"
      description="Vaccines, deworming and vet visits, and what's due next."
    />
  );
}
