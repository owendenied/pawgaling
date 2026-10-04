import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DesignPreview } from "@/components/design/design-preview";
import { Page } from "@/components/shell/page";
import { createMockData, MOCK_IDS } from "@/lib/mock";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

export default function DesignPage() {
  const { pets } = createMockData();
  const dog = pets.find((pet) => pet.id === MOCK_IDS.pets.bantay);
  const cat = pets.find((pet) => pet.id === MOCK_IDS.pets.mingming);
  if (!dog || !cat) notFound();

  return (
    <Page
      mood="petWorld"
      title="Design system"
      description="A live preview of the tokens, components, moods and avatar, for review."
    >
      <DesignPreview
        dog={{ species: dog.species, ...dog.traits }}
        cat={{ species: cat.species, ...cat.traits }}
      />
    </Page>
  );
}
