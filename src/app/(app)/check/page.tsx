import type { Metadata } from "next";

import { Page } from "@/components/shell/page";

export const metadata: Metadata = { title: "Symptom check" };

export default function CheckPage() {
  return (
    <Page
      mood="results"
      title="Symptom check"
      description="Show what's wrong with a short video, a few words and a tap where it hurts."
    />
  );
}
