import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmergencyView, ResultView } from "@/components/check/result-views";
import { formatDayAndTime } from "@/lib/format/dates";
import { createMockData } from "@/lib/mock";

export const metadata: Metadata = { title: "Check result" };

export default async function CheckResultPage({
  params,
  searchParams,
}: PageProps<"/check/[id]">) {
  const now = new Date();
  // Sample data until results are saved.
  const data = createMockData(now);
  const { id } = await params;
  const check = data.checks.find((item) => item.id === id);
  const pet = data.pets.find((item) => item.id === check?.petId);
  if (!check?.result || !pet) notFound();

  const props = {
    pet,
    check,
    result: check.result,
    bitten: check.personBitten || (await searchParams).bitten === "1",
    when: formatDayAndTime(check.createdAt, now),
  };
  return check.result.urgency === "go_now" ? (
    <EmergencyView {...props} />
  ) : (
    <ResultView {...props} />
  );
}
