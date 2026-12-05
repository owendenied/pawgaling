import {
  FlaskConical,
  ListChecks,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { DemoButton } from "@/components/landing/demo-button";
import { ScenarioView } from "@/components/safety/scenario-view";
import { STAGE_COPY, StageNumber } from "@/components/safety/safety-stages";
import { buttonVariants } from "@/components/ui/button";
import { Row, RowGroup } from "@/components/ui/row";
import { Segmented } from "@/components/ui/segmented";
import { startDemo } from "@/lib/auth/actions";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { buildSafetyScenarios, SAFETY_STAGES } from "@/lib/safety/scenarios";

export const metadata: Metadata = {
  title: "How Pawgaling keeps its AI safe",
  description:
    "The rules that check every AI answer before an owner sees it, and three cases you can step through.",
};

const CASE_LABELS = {
  "owner-danger": "Danger sign",
  "ai-medicine": "Medicine",
  "ai-missed": "AI missed it",
} as const;

/**
 * The public safety page: the path every symptom check's answer takes,
 * three cases run through the app's own safety code with the live rules,
 * and how the team checks its work. It's the long version of the
 * landing's safety promises, for owners who want to know and for anyone
 * reviewing the app.
 */
export default async function SafetyPage({
  searchParams,
}: PageProps<"/safety">) {
  const rules = await getRedFlagRules();
  const scenarios = buildSafetyScenarios(rules);
  const picked = (await searchParams).case;
  const scenario = scenarios.find((item) => item.id === picked) ?? scenarios[0];

  return (
    <ScreenMood mood="results" className="min-h-dvh bg-canvas">
      <header className="mx-auto max-w-3xl px-4 py-4">
        <Link
          href="/"
          className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-[28px]" />
          <span className="sr-only">, home</span>
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-4 type-title">How Pawgaling keeps its AI safe</h1>
        <p className="mt-3 type-body">
          Pawgaling uses Google&apos;s Gemini to look at a clip and read what an
          owner says. Before any answer reaches the owner, fixed rules check it
          and can overrule it. The AI never decides alone.
        </p>

        <section aria-labelledby="path-title" className="mt-10">
          <h2 id="path-title" className="type-section">
            The path every answer takes
          </h2>
          <ol className="mt-3 divide-y divide-line surface">
            {SAFETY_STAGES.map((stage, index) => (
              <li key={stage} className="flex gap-3 p-4 md:p-5">
                <StageNumber n={index + 1} />
                <div>
                  <h3 className="type-option text-ink">
                    {STAGE_COPY[stage].title}
                  </h3>
                  <p className="mt-1 type-body">{STAGE_COPY[stage].body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="cases-title" className="mt-10">
          <h2 id="cases-title" className="type-section">
            See the rules at work
          </h2>
          <p className="mt-2 type-body">
            These cases just ran through Pawgaling&apos;s own safety code, with
            the same {rules.length} danger-sign rules the app uses. Nothing was
            saved and no AI was called: the AI&apos;s answers are fixed drafts.
          </p>
          <Segmented
            label="Cases"
            className="mt-4"
            value={scenario.id}
            options={scenarios.map((item) => ({
              value: item.id,
              label: CASE_LABELS[item.id],
              href: `/safety?case=${item.id}`,
            }))}
          />
          <h3 className="mt-5 mb-3 font-heading text-[20px] font-semibold text-ink">
            {scenario.title}
          </h3>
          <ScenarioView scenario={scenario} />
        </section>

        <section aria-labelledby="proof-title" className="mt-10">
          <h2 id="proof-title" className="type-section">
            How we check our work
          </h2>
          <p className="mt-2 type-caption text-muted">As of December 2026.</p>
          <RowGroup className="mt-3">
            <Row
              icon={<ListChecks />}
              tone="ube"
              label={`${rules.length} danger-sign rules`}
              caption="Written by the team from published veterinary references, kept as data, and run before and after the AI."
            />
            <Row
              icon={<ShieldCheck />}
              tone="calamansi"
              label="920+ unit tests"
              caption="Including every safety step: the danger-sign rules, the medicine filter and the result checks."
            />
            <Row
              icon={<Smartphone />}
              tone="sky"
              label="100+ end-to-end tests on 3 devices"
              caption="The flows an owner uses, on an Android phone, an iPhone and a desktop browser."
            />
            <Row
              icon={<LockKeyhole />}
              tone="ube"
              label="43 database security tests"
              caption="One owner can never read or change another owner's pets, records or media."
            />
            <Row
              icon={<FlaskConical />}
              tone="calamansi"
              label="7 of 7 AI tasks evaluated"
              caption="Photo to avatar, symptom check, follow-up, record scan, vet summary, recovery recap and pet questions — every pipeline is tested with promptfoo."
            />
          </RowGroup>
        </section>

        <section className="mt-10 surface p-5 md:p-6">
          <p className="type-body">
            Pawgaling is a companion to veterinary care, not a replacement. It
            doesn&apos;t diagnose, never suggests a medicine or dose, and never
            says a vet isn&apos;t needed.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <form action={startDemo}>
              <DemoButton className={buttonVariants({ size: "lg" })}>
                Try it with a sample pet
              </DemoButton>
            </form>
            <Link
              href="/privacy"
              className="rounded-sm font-extrabold text-ube-ink underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              Privacy notice
            </Link>
          </div>
        </section>
      </main>
    </ScreenMood>
  );
}
