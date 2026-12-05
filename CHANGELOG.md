# Changelog

Every release of Pawgaling, newest first. Milestones M1 to M3 (Oct 11, Oct 25 and Nov 8, 2026) were not tagged; their work is in the commit history up to `v0.4.0`.

## v1.1.0: Dec 5, 2026

Production polish, security hardening, a rebuilt Rive cat rig, and a clinic-ready vet summary PDF.

- **Rebuilt Rive cat rig:** 4-bone IK walk and run navigation matching the dog rig, drawn coat/muzzle/ear/tail/bandage variants, refined Loaf and Wave animations, and an 8.5× smaller `.riv` bundle (`8.93 MB` → `1.04 MB`) (#209)
- **Home room & pet avatars:** frameless Home room with a see-through mobile top bar (#215), adding or replacing a pet's photo after onboarding (#216), live Rive rendering with simplified dog/cat customization controls (#217), and a split desktop reveal editor with a cleaner mobile sticky preview (#225)
- **Vet summary PDF:** clinic-document layout with EN/FIL AI disclaimers and page numbers printed on every page (#218)
- **Security & flow hardening:** web push, session, safety filter, header, and RLS hardening (#213); preserved pet selection across navigation, red-flag checks on demo check-in notes, microphone stream cleanup, static-asset proxy bypass, and clearer Bantay demo limp/recovery clips (#221, #223)
- **Public repository readiness:** redesigned README with hero artwork and live screenshots (#227), `SECURITY.md`, updated `.env.example` and Dependabot major-version ignores, and stabilized WebKit E2E coverage

## v1.0.0 (M6): Dec 3, 2026

The first stable release. Same app as `v1.0.0-rc.4`, which passed a physical phone pass on an Android phone and an iPhone on Dec 3.

What Pawgaling does in this release:

- **Living pet avatar:** one photo becomes a Rive dog or cat with the pet's coat, ears and tail, living in a room lit for Manila's time of day. It mirrors health: it looks unwell after a worrying check, heals through a recovery and celebrates at the end.
- **Symptom check:** a short clip, a description or voice note in English, Filipino or Taglish, and a tap on where it hurts (on a 3D exam body or the drawn pet). Red-flag rules run before and after the AI call; any match opens emergency mode. Results show urgency as an icon, a label and a colour, the moments seen in the clip, "Go to a vet if…" signs and the AI disclaimer.
- **Recovery follow-ups:** scheduled check-ins, doses recorded exactly as the vet prescribed, a care streak, "Then and now" clips and the Galing! finish.
- **Health records and reminders:** vaccines, deworming and wellness visits, vaccine-card scanning with the owner confirming every field, email reminders and web push.
- **Vet summary:** a share link with a QR code and a PDF to bring to the clinic.
- **Also:** "Ask about {name}", a daily check, a breath counter, demo mode with two sample pets, and a public `/safety` page that runs the real safety checks.

Changes since `v1.0.0-rc.4`: this changelog and the package version set to 1.0.0. No environment, database or consent changes.

## v1.0.0-rc.4 (M5): Dec 3, 2026

The fourth release candidate, the pet avatar pass.

- The Rive pets keep their anatomy in motion: the hound ear stays on the head through the hop, celebration and run; the cat has corrected shoulders and ears and a chest that moves with the rib cage; the sitting dog draws every dressing and the muzzle mask fits every muzzle (#199)
- The cat's hop no longer tears its chest and front paws: it steps from standing onto a drawn in-between pose, then into the leap, on every coat. The smooth cat's back runs level into the collar (#199)
- Wider scenes, so fast turns don't clip ears and tails; floor taps just below the paws walk the pet; the drawn pet turns its parts on their joints and its dressings shrink as a recovery heals (#199)
- The pet always looks like its Rive scene: the live pet takes over from a still of itself, every other pet and reduced motion show a still kept on the device, and the drawn stand-in never shows while a scene loads (#202)

No environment, database or consent changes. Emergency mode still hides the pet.

## v1.0.0-rc.3 (M5): Dec 3, 2026

The third release candidate, faster AI and the fixes from the live eval batch.

- Symptom checks and follow-ups try Gemini 3.5 Flash-Lite first, then 3.6 Flash, then 3.1 Flash-Lite. In the Dec 3 eval batch Flash-Lite scored triage 20/20 in about 4 s and follow-up 5/5 in about 3 s. Earlier models get a short try before the next one takes over, a busy model is skipped for 15 minutes, and Gemini 3+ Flash models are asked for low thinking (#198)
- Ask about {name}: refusals no longer name the medicine or condition asked about (`ask.v2`), the Animal Bite Treatment Center instruction is kept, answers without watch-for signs are accepted, and a question that gets no answer says to go to a vet now if the pet seems in danger (#200)
- Safety data: the breathing red flag catches 24 more Filipino and Taglish wordings (#201)
- The follow-up eval now reaches the model, and `pnpm eval` reads its key from `.env.eval.local` (#198)

Vercel: `AI_MODELS_TRIAGE` and `AI_MODELS_FOLLOWUP` list `gemini-3.5-flash-lite` first.

## v1.0.0-rc.2 (M5): Dec 2, 2026

The second release candidate, "Ask about {name}" and the daily check.

- Ask about {name}: typed or spoken questions about a pet on a check's result and on a recovery plan, with red flags and medicine questions answered by rule before any AI call (#187, #188, #189)
- Daily check and breath counter, compared only with two cited rules (#184, #185)
- 3D exam body on "Where does it hurt?", with the drawn pet as the fallback (#192, #196)
- Then and now: day 1's clip beside the latest check-in (#183)
- Vet hand-off: a QR code for the share link, a bite-center link and a save-the-PDF hint (#180)
- Capture: filming tips, a live voice meter, on-phone face blur and vaccine-card blackout suggestions (#181, #191)
- A public page at `/safety` that runs three scenarios through the real safety checks (#182)
- The demo plays its sample clips (#179); `triage.v3` adds the pet's sex (#191)
- Automated WCAG 2.2 AA audit on every screen (#191)

Consent wording is now version 2026-12-02 (#194). Migrations `pet_measurements`, `measurement_rules` and `pet_questions`.

## v1.0.0-rc.1 (M5): Nov 18, 2026

The release candidate, the 3D pet and its home.

- A 3D dog and cat built in Blender and drawn with three.js, with the drawn pet as the fallback (#105–#113, #116, #117). Replaced by Rive pets again in later releases.
- 3D exam: turn and zoom the pet and tap the exact part; the vet summary shows where the owner pointed (#114, #115)
- Rooms for Home, the check, Journal, Records and Galing!, lit for Manila's time of day (#118–#123)
- The pet's life: the bandage shrinks as a recovery goes on, keepsakes for finished recoveries and dose streaks (#129–#134)
- A "Simple pet" setting (#135); the service worker keeps the 3D models on the device (#137)

## v0.4.0 (M4): Nov 15, 2026

The full loop works, and the feature freeze starts.

- Final UI across every screen, one-colour nav icons, pet photos, the Recovery healing timeline, the "Filipino touches" switch and a step-by-step onboarding (#94, #95)
- Universal avatars: breed presets for dogs and cats, coat textures, markings, eye colours and accessories (#93); the onboarding photo is optional
- Fixes from the pre-freeze audit and the repo guard (#84, #85, #96)
- Next.js 16.4.5 and dependency updates (#86, #87, #89, #97)
