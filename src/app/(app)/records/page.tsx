import {
  FileText,
  Mail,
  Pencil,
  Plus,
  ScanText,
  Smartphone,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DueCalendar } from "@/components/records/due-calendar";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { getPetRecords, getPets } from "@/lib/data";
import {
  formatDayAndTime,
  formatDueIn,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import type { RecordKind } from "@/lib/types/records";

export const metadata: Metadata = { title: "Records" };

const KIND_HEADINGS: Record<RecordKind, string> = {
  vaccine: "Vaccines",
  deworming: "Deworming",
  vet_visit: "Vet visits",
};

export default async function RecordsPage({
  searchParams,
}: PageProps<"/records">) {
  const now = new Date();
  const pets = await getPets();
  const pet = choosePet(pets, (await searchParams).pet);
  if (!pet) redirect("/onboarding");
  const { healthRecords, reminders: allReminders } = await getPetRecords(
    pet.id,
  );

  const reminders = allReminders
    .filter((item) => new Date(item.dueAt) >= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const records = healthRecords.toSorted((a, b) =>
    b.givenOn.localeCompare(a.givenOn),
  );

  return (
    <Page
      mood="results"
      title="Records and reminders"
      description="Vaccines, deworming and vet visits, and what's due next."
    >
      <PetSwitcher pets={pets} currentId={pet.id} path="/records" />
      <Link
        href={`/summary/${pet.id}`}
        className={buttonVariants({ variant: "secondary", className: "mt-4" })}
      >
        <FileText aria-hidden />
        Vet summary for {pet.name}
      </Link>

      <section aria-labelledby="coming-up" className="mt-6">
        <h2 id="coming-up" className="text-2xl font-extrabold">
          Coming up for {pet.name}
        </h2>
        {reminders.length === 0 ? (
          <p className="mt-2 text-muted-foreground">Nothing due soon.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {reminders.map((reminder) => (
              <li
                key={reminder.id}
                className="rounded-2xl border-2 border-border bg-card p-4"
              >
                <p className="font-extrabold">{reminder.title}</p>
                <p className="text-muted-foreground">
                  {formatDayAndTime(reminder.dueAt, now)} ·{" "}
                  {formatDueIn(reminder.dueAt, now)}
                </p>
                <p className="mt-2 flex gap-4 text-sm text-muted-foreground">
                  {reminder.channels.map((channel) => (
                    <span
                      key={channel}
                      className="inline-flex items-center gap-1"
                    >
                      {channel === "email" ? (
                        <Mail aria-hidden className="size-4" />
                      ) : (
                        <Smartphone aria-hidden className="size-4" />
                      )}
                      {channel === "email" ? "Email" : "Push"}
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="calendar" className="mt-8">
        <h2 id="calendar" className="mb-3 text-2xl font-extrabold">
          Calendar
        </h2>
        <DueCalendar
          today={manilaDay(now)}
          items={reminders.map((reminder) => ({
            day: manilaDay(reminder.dueAt),
            label: reminder.title,
          }))}
        />
      </section>

      <section aria-labelledby="history" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="history" className="text-2xl font-extrabold">
            History
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/records/scan?pet=${pet.id}`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              <ScanText aria-hidden />
              Scan a card
            </Link>
            <Link
              href={`/records/new?pet=${pet.id}`}
              className={buttonVariants({ size: "sm" })}
            >
              <Plus aria-hidden />
              Add a record
            </Link>
          </div>
        </div>
        {records.length === 0 && (
          <p className="mt-2 text-muted-foreground">
            No records yet. Add vaccines, deworming and vet visits from{" "}
            {pet.name}&apos;s card.
          </p>
        )}
        {(Object.keys(KIND_HEADINGS) as RecordKind[]).map((kind) => {
          const list = records.filter((record) => record.kind === kind);
          if (list.length === 0) return null;
          return (
            <div key={kind} className="mt-4">
              <h3 className="text-lg font-extrabold">{KIND_HEADINGS[kind]}</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {list.map((record) => (
                  <li
                    key={record.id}
                    className="flex items-start gap-3 rounded-2xl border-2 border-border bg-card p-4"
                  >
                    <div className="flex-1">
                      <p className="font-extrabold">{record.name}</p>
                      <p className="text-muted-foreground">
                        Given {formatFullDate(record.givenOn)}
                        {record.nextDueOn &&
                          ` · Next due ${formatFullDate(record.nextDueOn)}`}
                      </p>
                    </div>
                    <Link
                      href={`/records/${record.id}/edit`}
                      aria-label={`Edit ${record.name}, given ${formatFullDate(record.givenOn)}`}
                      className={buttonVariants({
                        variant: "ghost",
                        size: "icon-sm",
                      })}
                    >
                      <Pencil aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </Page>
  );
}
