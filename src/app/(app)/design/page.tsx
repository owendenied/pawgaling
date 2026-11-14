import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DesignPreview } from "@/components/design/design-preview";
import { Page } from "@/components/shell/page";
import { createMockData, MOCK_IDS } from "@/lib/mock";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

const VIEWS = ["upcoming", "calendar", "history"];

export default async function DesignPage({
  searchParams,
}: PageProps<"/design">) {
  const { pets } = createMockData();
  const dog = pets.find((pet) => pet.id === MOCK_IDS.pets.bantay);
  const cat = pets.find((pet) => pet.id === MOCK_IDS.pets.mingming);
  if (!dog || !cat) notFound();
  // The segmented control's sample keeps its view in the URL, as Records does.
  const requested = (await searchParams).view;
  const view =
    typeof requested === "string" && VIEWS.includes(requested)
      ? requested
      : "upcoming";

  return (
    <Page
      mood="petWorld"
      title="Design system"
      description="The living spec: every token, every component in every state, the four moods and the motion catalogue."
      wide
    >
      <DesignPreview
        dog={{ species: dog.species, ...dog.traits }}
        cat={{ species: cat.species, ...cat.traits }}
        view={view}
      />
    </Page>
  );
}
