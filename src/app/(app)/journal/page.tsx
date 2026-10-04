import type { Metadata } from "next";

import { Page } from "@/components/shell/page";

export const metadata: Metadata = { title: "Health Journal" };

export default function JournalPage() {
  return (
    <Page
      mood="petWorld"
      title="Health Journal"
      description="Every check, check-in and recovery, kept like a scrapbook."
    />
  );
}
