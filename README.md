# Pawgaling

_For the days between vet visits._

Pawgaling is a web app that helps Filipino pet owners look after their dogs and cats between vet visits. Each pet gets a living, animated avatar, built from a photo of the real pet, that mirrors its health. When something seems wrong, owners can run a symptom check with a short video and a description in English, Filipino or Taglish. They can follow the recovery with scheduled check-ins and keep vaccine records with reminders.

> **Pawgaling is a companion to veterinary care, not a replacement for it.** It helps owners notice problems early, keep health records organized, and arrive at the vet better prepared. It does not diagnose illness, prescribe treatment, or replace regular checkups, vaccinations or medication prescribed by a veterinarian.

## Status

🚧 In development: an 8-week final project, October – November 2026.

## Features

- **Living pet avatar:** made from a photo of the real pet; reacts to its health and recovery.
- **Symptom check:**
  - Inputs: video plus a description (typed or spoken), and a tap on the avatar to show where it hurts.
  - Result: one of three urgency levels, with plain-language reasoning and highlighted moments in the video.
  - Safety: hard-coded red-flag rules can override the result at any time.
- **Recovery follow-ups:** scheduled check-ins, a medication streak, and a scrapbook-style health journal.
- **Health records and reminders:** scan a vaccine card to build a schedule, with reminders for vaccines and annual wellness visits.
- **Vet summary:** a shareable link and PDF to bring to the clinic.

## Tech stack

Next.js 16 · TypeScript · Tailwind CSS · shadcn/ui · Motion · Rive · Supabase · Gemini API (Vercel AI SDK) · Inngest · Resend · Vitest · Playwright · promptfoo · Vercel

## Getting started

Setup instructions will be added once the app is scaffolded.

```bash
pnpm install
cp .env.example .env.local   # then fill in the values
pnpm dev
```

## Team

| Role                     | Member   |
| ------------------------ | -------- |
| Project Lead + Artist    | Kierzene |
| Frontend Developer       | _TBD_    |
| Backend and AI Developer | _TBD_    |

## License

The source code is released under the [MIT License](LICENSE). The Pawgaling name, logo, avatar artwork and illustrations are **not** covered by the MIT License. All rights reserved.
