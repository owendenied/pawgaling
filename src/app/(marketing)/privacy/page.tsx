import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { GEMINI_TERMS_URL, PRIVACY_CONTACT_EMAIL } from "@/lib/privacy";

export const metadata: Metadata = { title: "Privacy notice" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="type-section">{title}</h2>
      <div className="mt-2 flex flex-col gap-3 type-body">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-snow">
      <header className="mx-auto max-w-2xl px-4 py-4">
        <Link
          href="/"
          className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-[28px]" />
          <span className="sr-only">, home</span>
        </Link>
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-16">
        <h1 className="mt-4 type-title">Privacy notice</h1>
        <p className="mt-2 type-caption text-muted">
          Last updated December 2026
        </p>
        <p className="mt-4 type-body">
          Pawgaling helps you look after your dog or cat between vet visits.
          This notice explains what we collect, why, and your rights, following
          the Data Privacy Act of 2012 (RA 10173).
        </p>

        <Section title="What we collect">
          <ul className="flex list-disc flex-col gap-2 pl-6">
            <li>Your email address, to sign you in and send reminders.</li>
            <li>
              Your pets&apos; profiles: name, species, breed, birth date, sex
              and weight.
            </li>
            <li>The photos, videos and voice notes you add.</li>
            <li>
              The questions you ask about your pets, with their answers. A
              question you say aloud is kept as words: the recording is deleted
              once it&apos;s answered.
            </li>
            <li>
              What you write in symptom checks and check-ins, and the records
              and medicines you enter.
            </li>
            <li>
              Your answers to the daily check on Home (energy and eating), to
              show them on your pet and keep your care streak.
            </li>
            <li>
              The breath counts you take, with whether your pet was asleep,
              resting or awake.
            </li>
          </ul>
          <p>
            We use them only to run Pawgaling: drawing the avatar, checking
            symptoms, tracking recoveries and sending reminders. We don&apos;t
            sell your data or show ads.
          </p>
        </Section>

        <Section title="Who else handles it">
          <p>
            Photos, videos, voice notes, descriptions and the questions you ask
            about your pets are processed by Google&apos;s Gemini API. We use
            its free tier: under{" "}
            <a
              href={GEMINI_TERMS_URL}
              className="rounded-md font-extrabold text-ube underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              Google&apos;s free-tier terms
            </a>
            , Google may use what you send to improve its products, and people
            at Google may read it. Please keep people&apos;s faces, names and
            addresses out of what you share.
          </p>
          <p>
            Our database and file storage (Supabase), hosting (Vercel) and
            reminder emails (Resend) also handle data for us.
          </p>
        </Section>

        <Section title="How we protect it">
          <p>
            Before anything leaves your phone, we remove the location and other
            hidden details from photos and videos. During video preparation, we
            also check for people&apos;s faces and blur them on your phone when
            your browser supports it.
          </p>
          <p>
            When you scan a vaccine or deworming card, personal details like
            names, addresses, phone numbers and email addresses can be blacked
            out on your phone before the photo is uploaded. Everything you save
            is kept in private storage, and only you can see your pets.
          </p>
        </Section>

        <Section title="On your device">
          <p>
            So it works faster, Pawgaling keeps a few things in your browser:
            your settings (sound, motion, the simple pet and language) and
            cached avatar assets. Your photos, videos, voice notes and what you
            write aren&apos;t kept there; they load through private links that
            expire within an hour. Clearing this site&apos;s data in your
            browser removes everything it kept.
          </p>
        </Section>

        <Section title="Your rights">
          <p>
            You can ask to see, correct or delete your data, or object to how
            it&apos;s used. You can also delete any pet, photo or video, or your
            whole account, in the app at any time. Deleting removes your data
            from Pawgaling, but not copies Google may have kept under its
            free-tier terms.
          </p>
          <p>
            You must be 18 or older, or have a parent&apos;s or guardian&apos;s
            permission, to use Pawgaling.
          </p>
        </Section>

        <Section title="Contact us">
          <p>
            Email{" "}
            <a
              href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
              className="rounded-md font-extrabold text-ube underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              {PRIVACY_CONTACT_EMAIL}
            </a>{" "}
            with any privacy question or request.
          </p>
        </Section>
      </main>
    </div>
  );
}
