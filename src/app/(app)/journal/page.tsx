import { PawPrint } from "lucide-react";
import type { Metadata } from "next";
import { Patrick_Hand } from "next/font/google";
import { notFound } from "next/navigation";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { getPetRecovery } from "@/lib/data/recovery";
import { formatDay } from "@/lib/format/dates";
import { journalEntries } from "@/lib/journal";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Health Journal" };

// Loaded here only, so other pages don't download it.
const hand = Patrick_Hand({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-patrick-hand",
});

export default async function JournalPage({
  searchParams,
}: PageProps<"/journal">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) notFound();
  const [checks, recovery, { healthRecords }] = await Promise.all([
    getChecks(pet.id),
    getPetRecovery(pet.id),
    getPetRecords(pet.id),
  ]);
  const entries = journalEntries(
    {
      checks,
      plans: recovery.plans,
      checkIns: recovery.checkIns,
      healthRecords,
    },
    pet.id,
  );

  return (
    <div className={cn(hand.variable, "flex flex-1 flex-col")}>
      <Page
        mood="petWorld"
        title="Health Journal"
        titleClassName="font-hand text-4xl font-normal"
        description={`${pet.name}'s story, kept like a scrapbook.`}
      >
        <PetSwitcher pets={pets} currentId={pet.id} path="/journal" />
        {entries.length === 0 ? (
          <p className="mt-6 text-lg">Nothing here yet.</p>
        ) : (
          <ol className="mt-8 flex flex-col gap-8">
            {entries.map((entry, index) => (
              <li key={entry.id}>
                <article
                  className={cn(
                    "relative rounded-3xl border-2 border-border bg-card p-5 shadow-[0_4px_0_var(--color-border)]",
                    // Entries with a photo or clip are pinned in like polaroids.
                    entry.hasMedia && (index % 2 ? "rotate-1" : "-rotate-1"),
                  )}
                >
                  {entry.hasMedia && (
                    <>
                      <span
                        aria-hidden
                        className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 rounded-sm bg-mango/50"
                      />
                      <div
                        aria-hidden
                        className="mb-4 flex aspect-video items-center justify-center rounded-xl bg-muted"
                      >
                        <PawPrint className="size-10 text-input" />
                      </div>
                    </>
                  )}
                  <p className="text-sm text-muted-foreground">
                    <time dateTime={entry.at}>{formatDay(entry.at, now)}</time>
                  </p>
                  <h2 className="font-hand text-2xl">{entry.title}</h2>
                  {entry.urgency && (
                    <div className="mt-2">
                      <UrgencyBadge urgency={entry.urgency} />
                    </div>
                  )}
                  <p className="mt-2">{entry.text}</p>
                </article>
              </li>
            ))}
          </ol>
        )}
      </Page>
    </div>
  );
}
