# Design system

How Pawgaling looks, reads and moves: principles, tokens, type, shape and depth, the four moods, motion, components, the shells, states, accessibility and the guardrails. Everything here is built: the tokens and utilities live in [`src/app/globals.css`](../src/app/globals.css), the components in [`src/components/ui/`](../src/components/ui/), [`src/components/design/`](../src/components/design/) and [`src/components/shell/`](../src/components/shell/). The living spec at `/design` renders every token and component in every state, the four moods and the motion catalogue from the real components, so it can't drift from the app. Checked December 2026.

The benchmark for craft is Duolingo's signed-in product: a guided lesson shell, chunky 3D controls, a mascot that reacts and real celebrations. Pawgaling keeps its own identity on top of that: ube as the brand, sentence-case labels, Filipino touches, a recovery shown as time passing rather than a game map, and no hearts, leagues, gems or guilt.

## Principles

- **One thing per screen.** Every screen has one purpose and one primary button. If a screen asks for two decisions it becomes two screens; extra sections move behind a tab or a tap.
- **Colour has a job.** Ube is the brand and the main action. Mango is reward and streaks. Calamansi is done. Sky is information and reminders. Papaya is warmth and "see a vet soon". Gumamela is emergencies, and nothing else.
- **Depth means pressable.** A solid bottom edge promises the thing moves when touched. Static cards, badges and panels are flat with a border.
- **The pet is the mascot.** The avatar is on screen at beginnings and endings, and reacts. It never delivers a medical result.
- **Motion rewards; it never delays.** Feedback lands in under 100ms, entrances take 150–250ms, nothing blocks a tap, and things done all day (switching sections) don't animate.
- **Safety is calm.** The closer a screen is to a medical result, the stiller it gets. Emergency mode doesn't move.

## Colour

All colours are `@theme` tokens in `globals.css`, and the default Tailwind palette is switched off (`--color-*: initial`), so `bg-blue-500` doesn't exist. Use the token classes (`bg-snow`, `text-ink-soft`, `border-line`), never raw hex. Only `white` and `black` are kept, for overlays and the scrim.

### Canvas, white cards and neutrals

The places (Home, Recovery, Records, the Journal, Settings and results) sit on `canvas`, a breath of ube, and their content sits on white cards with no border. Flows that ask one thing (onboarding, the check's questions, forms, sign-in) and emergency screens stay on plain `snow`. Saturated colour appears only where it means something. No section has a coloured header band of its own: every place shares one plain header (a `type-title` heading, an optional line, one action), so they read as one app.

| Token       | Hex       | Use                                                                                |
| ----------- | --------- | ---------------------------------------------------------------------------------- |
| `snow`      | `#FFFFFF` | Every card; the ground of flows, sign-in and emergency screens                     |
| `canvas`    | `#F3F1F8` | The ground of the places and results, under white cards                            |
| `cloud`     | `#F7F5FB` | Quiet fills: input backgrounds, skeletons, the watch-for block, hovered rows       |
| `line`      | `#E5E1EE` | 2px borders on cards, options, chips; dividers; the progress track                 |
| `line-edge` | `#D2CCE0` | The solid edge under neutral pressable things                                      |
| `input`     | `#8A879A` | Outlines that must be seen to use a control: form fields, checkbox and radio boxes |
| `ink`       | `#2B2840` | Headings, labels, icons                                                            |
| `ink-soft`  | `#4A4560` | Long body copy (`type-body` sets it)                                               |
| `muted`     | `#615C76` | Secondary text and captions                                                        |

The Lambing look (see [its shell](#the-lambing-shell-in-progress)) adds a warm paper set, used only there:

| Token         | Hex       | Use                                                              |
| ------------- | --------- | ---------------------------------------------------------------- |
| `paper`       | `#F6F1EA` | The ground under the pet's portrait                              |
| `paper-line`  | `#EFE9E1` | Hairlines and the sheet's grabber                                |
| `paper-muted` | `#625B55` | Small secondary text on white or paper (5.9:1 on paper)          |
| `paper-faint` | `#968A7D` | Large secondary text on white only, such as "of 4" (3.4:1)       |
| `heart`       | `#FF6B8A` | The hearts that rise when the pet is petted, never text or state |

### Colours with a job

Each job colour is a family of four, the way Duolingo pairs every colour with a darker edge twin: the **face**, the **edge** under it, a **tint** for backgrounds and an **ink** for text on that tint.

| Family      | Face      | Edge      | Tint      | Ink       | Job                                                     |
| ----------- | --------- | --------- | --------- | --------- | ------------------------------------------------------- |
| `ube`       | `#7A4FF0` | `#5A34C4` | `#EFE9FF` | `#4C2BB0` | Brand, the primary action, selection, the current place |
| `mango`     | `#FFC21A` | `#E09F00` | `#FFF3CC` | `#7A5200` | Reward, streaks, celebration; the `monitor` badge       |
| `papaya`    | `#FF8A3D` | `#E06A1C` | `#FFE9D9` | `#9A4208` | Warm accents; the `see_vet_soon` badge                  |
| `calamansi` | `#58C322` | `#429C14` | `#E3F8D4` | `#2C6B0C` | Done, given, completed                                  |
| `sky`       | `#1EAEF0` | `#1490CB` | `#DDF3FF` | `#0B6A9C` | Information, reminders, records                         |

**Gumamela** (`#E5484D`) is for emergencies only. Its two shades are mixed from the tokens, never new hues: `gumamela-edge` (gumamela 70% with ink, the emergency button's edge) and `gumamela-tint` (gumamela 12% on white, behind small emergency text).

**Scene colours** (`wall`, `wall-light`, `floor`, `planks`, `wood`, the leaves, the rooftops, the window's sky bands `sky-morning-*`, `sky-golden-*`, `sky-night-*`, the banig, the pot, the little photos, `muzzle`, `tongue`) are for illustration only, never UI. Their values are in `globals.css`. `card` (`#FFFFFF`) remains as shadcn/ui's card surface.

**Outside CSS:** [`brand-colors.ts`](../src/lib/design/brand-colors.ts) holds the few colours needed where CSS can't reach (the manifest, the browser's theme colour, the generated app icons, the SVG pet's coat maths), and a unit test keeps them equal to `globals.css`. `ink`, `white` and `wall` must not change: the avatar's coat contrast maths reads all three. The reminder email and the vet summary PDF write their colours out as hex, since neither can read the CSS.

### Text on each colour

WCAG 2.2 AA needs 4.5:1 for normal text and 3:1 for large text (24px, or 18.66px bold) and for graphics. Every pair below was calculated with the WCAG formula.

| Text or graphic | On                  | Contrast    | OK for                                                                                      |
| --------------- | ------------------- | ----------- | ------------------------------------------------------------------------------------------- |
| `ink`           | `snow` / `cloud`    | 14.2 / 13.1 | All text                                                                                    |
| `ink-soft`      | `snow`              | 9.1         | All text                                                                                    |
| `muted`         | `snow` / `cloud`    | 6.4 / 5.9   | All text                                                                                    |
| `muted`         | `ube-tint` / `wall` | 5.4 / 5.0   | All text                                                                                    |
| `white`         | `ube`               | 5.0         | All text (button labels)                                                                    |
| `ube`           | `snow` / `cloud`    | 5.0 / 4.6   | All text (links)                                                                            |
| `ube`           | `ube-tint` / `wall` | 4.2 / 3.9   | **Not for text.** Use `ube-ink`                                                             |
| `ube-ink`       | `ube-tint` / `wall` | 7.8 / 7.3   | All text (picked options, the nav)                                                          |
| `ube-ink`       | `snow`              | 9.2         | All text (the timeline's "Next")                                                            |
| `ink-soft`      | `ube-tint`          | 7.7         | All text (the Next up card)                                                                 |
| `ink`           | `mango` / `papaya`  | 8.8 / 6.1   | All text (urgency badges)                                                                   |
| `ink`           | `calamansi` / `sky` | 6.2 / 5.7   | All text                                                                                    |
| `white`         | `calamansi` / `sky` | 2.3 / 2.5   | **Never**                                                                                   |
| `white`         | `mango` / `papaya`  | 1.6 / 2.4   | **Never**                                                                                   |
| `mango-ink`     | `mango-tint`        | 6.2         | All text                                                                                    |
| `papaya-ink`    | `papaya-tint`       | 5.7         | All text                                                                                    |
| `calamansi-ink` | `calamansi-tint`    | 5.8         | All text                                                                                    |
| `calamansi-ink` | `snow`              | 6.5         | All text (the timeline's "Better")                                                          |
| `sky-ink`       | `sky-tint`          | 5.2         | All text                                                                                    |
| `ink`           | `gumamela-tint`     | 12.2        | All text                                                                                    |
| `white`         | `gumamela`          | 3.9         | **Large text only (24px+)**                                                                 |
| `gumamela`      | `gumamela-tint`     | 3.4         | The emergency note's border only                                                            |
| `input`         | `snow` / `cloud`    | 3.5 / 3.2   | Form field and checkbox outlines                                                            |
| `line`          | `snow`              | 1.3         | Decoration only (see Accessibility)                                                         |
| `line-edge`     | `snow`              | 1.6         | Decoration only: the timeline's dotted track and upcoming rings, which a label always names |

The rules that follow from it:

- **White text only on ube.** On mango, papaya, calamansi and sky the text is `ink`. White on calamansi or sky is the pair to never ship.
- **Text on `ube-tint` or the wall is `ube-ink`**, never `ube`.
- **On a tint, use that family's ink** (`mango-ink` on `mango-tint`, and so on).
- **Body copy is `ink-soft`** (`type-body`); full `ink` is for headings and labels.

### Gumamela rules

- **Gumamela is for emergencies only.** It never marks deletes, errors or anything else; `destructive` is neutral ink.
- **No small text on or in gumamela.** No text colour reaches 4.5:1 on it.
- **Large text may sit on it:** white, 24px or larger. The `emergency` button variant fixes that size.
- **Small emergency text** is `ink` on `gumamela-tint`, with a 2px `gumamela` border.

### Urgency

`<UrgencyBadge urgency=…>` ([`urgency-badge.tsx`](../src/components/design/urgency-badge.tsx)) is the one way to show an urgency level: icon, the exact label from `URGENCY_LABELS` and colour together, never colour alone. A check's result card adds [`UrgencyMeter`](../src/components/design/urgency-meter.tsx) above the badge: three segments from "Monitor at home" to "Go to a vet now", filled up to the result's level in that level's colour. It is a picture beside the badge, never instead of it, so it is hidden from screen readers; gumamela fills it only for `go_now`.

| Urgency        | Label                                 | Icon  | Look                                        |
| -------------- | ------------------------------------- | ----- | ------------------------------------------- |
| `go_now`       | Go to a vet now                       | Siren | `ink` on `gumamela-tint`, `gumamela` border |
| `see_vet_soon` | See a vet within 24–48 hours          | Clock | `ink` on `papaya`                           |
| `monitor`      | Monitor at home and check in tomorrow | Eye   | `ink` on `mango`                            |

### shadcn/ui theme

The primitives in `src/components/ui/` read semantic colours, mapped onto the tokens in `:root`: `background` is `snow`, `primary` is `ube`, `secondary` and `accent` are `ube-tint`, `border` is `line`, `input` is `input`, `ring` is `ube`, and `destructive` is `ink`. `card`, `muted` and `input` are brand tokens, so `bg-muted` is the text colour, not a surface. Restyle anything `shadcn add` brings in to these tokens. There's no dark theme: `dark:` only applies under a `.dark` class the app never sets.

The browser's own parts follow the palette: selection is `ube-tint`, the caret and native accents `ube`, scrollbars `line`, and the phone's tap highlight is off because every control gives its own press.

## Type

| Font    | Weights            | Use                                           |
| ------- | ------------------ | --------------------------------------------- |
| Fredoka | 500–700 (variable) | Headings, buttons, stat numbers, the wordmark |
| Nunito  | 500–800 (variable) | Everything else (`font-sans`, the default)    |

Both are loaded in [`src/app/layout.tsx`](../src/app/layout.tsx) with `next/font`, which self-hosts the files, so no request reaches Google at run time. `font-synthesis-weight: none` stops the browser from faking a bold past Fredoka's 700. Every `h1`–`h6` is Fredoka 600 with balanced line breaks; paragraphs wrap with `text-wrap: pretty`. The vet summary PDF is the one exception: it uses Helvetica, which every PDF reader has.

### The scale

Sizes are `type-*` utilities in `globals.css`. They are named `type-*`, not `text-*`, so `cn` never mistakes a size for a colour and drops it. Phone size first; the desktop size applies from 1024px.

| Utility          | Font and weight | Phone / desktop   | Use                                                      |
| ---------------- | --------------- | ----------------- | -------------------------------------------------------- |
| `type-display`   | Fredoka 700     | 40 / 64, tight    | The landing headline. One per page                       |
| `type-celebrate` | Fredoka 700     | 36 / 48           | "Galing!", "Meet Bantay!"                                |
| `type-question`  | Fredoka 600     | 26 / 32           | The one question on a flow screen                        |
| `type-title`     | Fredoka 600     | 26 / 32           | Page titles                                              |
| `type-section`   | Fredoka 600     | 20 / 22           | Section and card titles                                  |
| `type-option`    | Nunito 700      | 17                | Option and row labels                                    |
| `type-body`      | Nunito 500      | 16 / 17, 1.5      | Body copy; sets `ink-soft` itself                        |
| `type-caption`   | Nunito 600      | 14                | Captions and meta                                        |
| `type-eyebrow`   | Nunito 800      | 13, 0.08em, upper | Eyebrows and table heads: the only uppercase text        |
| `type-stat`      | Fredoka 700     | 32 / 40           | Stat numbers, with `tabular-nums` so counts don't jitter |

Button labels are Fredoka 600 at 17px (15 on small buttons, 18 on large), set by the button sizes. The desktop sidebar's place labels are 15px Nunito 800 in sentence case; the phone's tab labels are 13px. For a one-off size, write an arbitrary value (`text-[17px]`), never a new theme name.

## Shape

| Thing                                | Radius | Class               |
| ------------------------------------ | ------ | ------------------- |
| Checkbox boxes, small tiles          | 8px    | `rounded-lg`        |
| Icon tiles, small buttons            | 12px   | `rounded-xl`        |
| Buttons, options, inputs, rows       | 16px   | `rounded-2xl`       |
| Large buttons                        | 18px   | `rounded-button-lg` |
| Cards                                | 20px   | `rounded-card`      |
| Stages (the room), marketing panels  | 28px   | `rounded-stage`     |
| Chips, progress bars, timeline stops | Round  | `rounded-full`      |

Borders are 2px everywhere: `line` on cards, options and chips, `input` on fields and boxes. Give an element **one** radius class: `cn` doesn't know the custom names, so it can't resolve `rounded-2xl rounded-card`.

## Depth

Two kinds, each with one job. **Pressable things** stand on a solid edge and sink into it (below): the brand's toy-like press. **Surfaces** get one of two soft, ink-tinted shadows: `shadow-card` lifts a white card off the canvas, barely, so it reads as paper rather than a floating box; `shadow-float` is for chrome that hovers over content (the bottom bar, menus, popovers, sheets). Tailwind's own shadows are switched off (`--shadow-*: initial`), so these and `shadow-polaroid` (a 3px solid lip for the scrapbook) are the only ones.

- **`surface`** (a utility in `globals.css`): `snow`, the `card` radius and `shadow-card`, no border. Every card, row group and panel on the canvas uses it. It doesn't print a shadow, so printed pages (the vet summary) add `print:border-2`.
- **`press`**: a 140ms squeeze to 97% on `:active`, for things that don't stand on an edge (pressable cards, the top bar's round buttons, the pet chip). Never both `press` and `edge` on one element, and never `edge` on a `surface`: the soft shadow and the hard edge would fight.

### The `edge` utility

Every pressable thing uses one utility, so the press feels identical everywhere:

```css
@utility edge {
  --depth: 4px;
  box-shadow: 0 var(--depth) 0 var(--edge, var(--color-line-edge));
  transition: transform 90ms var(--ease-out-strong);
  /* :active (not disabled): translateY(var(--depth)), edge collapses to 0 */
  /* hover, on (hover: hover) and (pointer: fine) only: translateY(-1px),
     edge grows by 1px */
  /* reduced motion: no transition, the press is instant */
}
```

- **The face travels the whole depth,** so the bottom of the control stays where it was and nothing around it shifts. Only `transform` is transitioned; the edge snaps, which at 90ms can't be seen.
- **Hover lifts 1px on mouse pointers only,** so phones never get a stuck hover. Colour never changes on hover, so contrast can't drop.
- **Set the edge colour** with `[--edge:var(--color-ube-edge)]`; it defaults to `line-edge`.
- **Set the depth** with `depth-1` (2px: chips, small buttons, rows that open something), `depth-2` (4px, the default: buttons, option cards, pressable cards) or `depth-3` (6px: the landing hero button). Button sizes set 3px (`sm`) and 5px (`lg`) directly.
- **Disabled lies flat:** a `line` face, a `muted` label and no edge (`--edge: transparent`). The press and hover skip `:disabled`, `[aria-disabled="true"]` and `[data-disabled]`. Nothing fades to 50%.
- In an emergency, the global rule in `globals.css` stops the transition too.

### Focus

Every control shows a 3px `ube` ring on keyboard focus, 2px out (3px on chips, clear of the picked border):

`outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube`

Leave out `outline-solid` and the ring never shows: `outline-hidden` sets the style to none and `outline-3` only the width. `outline-hidden`, unlike `outline-none`, still draws a ring in Windows high-contrast mode. Controls drawn over a hidden native input (option cards, switches, choice pills) put the ring on the visible part with `peer-focus-visible:`.

## Logo

- The lowercase wordmark **pawgaling** in Fredoka 600, with the **w** drawn as the w-paw: a thick rounded w with four toe beans above it.
- `<Wordmark>` ([`wordmark.tsx`](../src/components/brand/wordmark.tsx)) draws it as text plus an inline SVG, and screen readers read it as "pawgaling". The paw is 0.85 times the letter size tall and 1.1 times as wide as it is tall, sitting on the baseline. Set the size with a font-size class.
- Colors: ink letters with an ube paw on light surfaces (`tone="ink"`), white letters with a mango paw on ube (`tone="white"`). Nothing else. Never stretch it, outline it or add effects.
- The smallest wordmark is 18px. Below that, use the app icon.
- **App icon and favicon:** the white paw on an ube square with 25% rounded corners. The paw's shapes live once, in [`paw-mark.ts`](../src/lib/design/paw-mark.ts), and every icon is drawn from them:

| File                                                                          | What                                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`src/app/icon.tsx`](../src/app/icon.tsx)                                     | The browser tab icon, as SVG                                             |
| [`src/app/apple-icon.tsx`](../src/app/apple-icon.tsx)                         | The iPhone Home Screen icon, a 180px PNG (iOS rounds the corners itself) |
| [`src/app/app-icons/[name]/route.tsx`](../src/app/app-icons/[name]/route.tsx) | The installed app's PNGs at 192 and 512, and a square maskable one       |

The manifest ([`manifest.ts`](../src/app/manifest.ts)) lists the PNGs. Its launch screen and the browser's theme colour are white, so the phone's status bar matches the white screens; Home sets `wall` for itself, since its room reaches the top of the screen.

## Moods

Every screen sits in one of four moods, and the moods win over every other rule here. They separate screens that **ask** from screens that **tell**. Wrap each page in `<Page mood=…>`, `<FlowShell mood=…>` or `<ScreenMood mood=…>` ([`screen-mood.tsx`](../src/components/design/screen-mood.tsx)); the rules live in [`moods.ts`](../src/lib/design/moods.ts).

| Mood        | Screens                                                                          | Ground   | Motion                             | Sound | Avatar      |
| ----------- | -------------------------------------------------------------------------------- | -------- | ---------------------------------- | ----- | ----------- |
| `petWorld`  | Home, Recovery, the Journal, the reveal, Galing!, the landing page               | `canvas` | Springs as designed; the pet idles | Yes   | Shown       |
| `flow`      | Onboarding, the check's and check-in's questions, record and plan forms, sign-in | `snow`   | Springs as designed; nothing idles | Yes   | Shown       |
| `results`   | A check's result, a follow-up's result, the vet summary, Records, Settings       | `canvas` | Every spring becomes `gentle`      | No    | Shown       |
| `emergency` | Emergency mode only                                                              | White    | None: Motion skips every animation | No    | Steps aside |

- **Results:** calm copy, no bounce and no confetti. Urgency is always `<UrgencyBadge>`, and disclaimers stay visible with their text untouched.
- **Emergency:** still. No scene, no pet, no motion and no sound, with one clear action ("Go to a vet now", the `emergency` button) plus the vet summary (the check's own, or the pet's when nothing was saved). `MOOD_RULES.emergency` is `{ motion: "none", sound: false, avatar: false, surface: "bg-white" }`. `<ScreenMood mood="emergency">` wraps its children in `MotionConfig skipAnimations`, and a rule in `globals.css` (`[data-mood="emergency"]`) stops every CSS transition and animation on the whole page while an emergency screen shows, the navigation included. An emergency screen never renders inside a `FlowShell`. The design preview's emergency sample sits inside `[data-preview]`, so it stills only itself.
- **Sound:** a mood only allows sound; the owner's sound setting still has to be on.
  - The sounds are three short tones made in the browser with the Web Audio API ([`sounds.ts`](../src/lib/design/sounds.ts)), not audio files: `tap` when the pet is petted, `cheer` on every third tap and on Galing!, and `given` when a dose is marked. Each is under half a second and quiet.
  - Play them only through `useSound()` ([`use-sound.ts`](../src/components/design/use-sound.ts)), which checks the setting and the screen's mood, so results and emergencies stay silent whatever calls it.
- Components read the mood with `useScreenMood()`: `Confetti` and `StatTile`'s count-up only play in `petWorld`.

## Motion

Presets live in [`src/lib/design/motion.ts`](../src/lib/design/motion.ts). Components never tune their own springs: they ask the mood with `useMoodTransition(name)`, which returns the spring as designed in `petWorld` and `flow`, `gentle` in `results`, and an instant change in an emergency.

### Springs

| Spring      | Visual duration | Bounce | Use                                                     |
| ----------- | --------------- | ------ | ------------------------------------------------------- |
| `snappy`    | 0.2s            | 0.15   | Option picked, chips, the switch knob, the confirmation |
| `bouncy`    | 0.4s            | 0.4    | Things that pop in: a badge, a tile, a bubble           |
| `gentle`    | 0.35s           | 0      | Content moving between steps; everything on results     |
| `celebrate` | 0.6s            | 0.55   | The reveal, the trophy, a streak growing                |

### Entrances

Use with `initial="hidden" animate="shown"` (and `exit="gone"` where a preset has one). They only move `transform` and `opacity`; a unit test checks it. Nothing starts from `scale(0)`.

| Preset   | From                                               | Use                                         |
| -------- | -------------------------------------------------- | ------------------------------------------- |
| `fadeUp` | 12px below, transparent                            | Cards and rows arriving                     |
| `pop`    | 90% scale, transparent                             | Badges, ticks, tiles                        |
| `stepIn` | 24px to the side, transparent; leaves to the other | A flow's next question, mirrored going back |
| `banner` | Its own height below                               | The flow footer's confirmation              |

**Stagger:** lists wait `staggerDelay(index)`, 40ms per item, capped at six items, so the seventh item onwards arrives with the sixth.

**Timing:** a press is 90ms. Anything entering takes 150–250ms on the strong ease-out (`ease-out-strong`, `cubic-bezier(0.23, 1, 0.32, 1)`); anything leaving takes about two thirds of that. Popovers, menus and dialogs scale from 97% at their trigger in 200ms and leave in 150ms.

### CSS animations

For things that move before React is ready, or that loop. Each has a `reduce-motion:` fallback where it's used.

| Utility              | What                                                               | Reduced motion            |
| -------------------- | ------------------------------------------------------------------ | ------------------------- |
| `animate-fade-in`    | Opacity, 240ms                                                     | Kept (it is the fallback) |
| `animate-fade-up`    | 12px rise and fade, 240ms                                          | `animate-fade-in`         |
| `animate-pop-in`     | From 90% scale, 260ms with overshoot                               | `animate-fade-in`         |
| `animate-track-fill` | The healing timeline's fill sliding in from its start, 500ms, once | None (it is simply there) |
| `animate-bean`       | The paw loader's beans, in turn                                    | None (beans hold still)   |
| `animate-shimmer`    | A skeleton's highlight sliding across                              | Highlight hidden          |
| `animate-pulse-once` | The flame when a streak grows; the timeline's next stop on load    | None                      |

### The catalogue

Every moving thing in the app, so nothing gets invented in a component. `/design` plays each one with a replay button.

| Moment                | What moves                                                                                                                                                                        | Moods             |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Press                 | The face sinks into its edge                                                                                                                                                      | All but emergency |
| Option picked         | The tick pops in                                                                                                                                                                  | flow, petWorld    |
| Progress bar          | The fill slides with `translateX` inside a clipped track, never `width`                                                                                                           | flow              |
| Next step             | The old question leaves one side as the new one arrives from the other                                                                                                            | flow              |
| Footer confirmation   | A calamansi-tint bar rises with a tick and two words                                                                                                                              | flow, petWorld    |
| Dose marked           | Today's circle fills with a tick that pops in, the araw pulses once                                                                                                               | petWorld          |
| Timeline on load      | The solid part slides from the start to today; the next stop pulses once                                                                                                          | petWorld          |
| Check-in just done    | Its stop pops in, for ten minutes after it was finished                                                                                                                           | petWorld          |
| Avatar reveal         | Framed photo shimmers while loading, then twin builds part by part (body, coat, ears, tail, wag at 280ms beats), confetti, `celebrate()` (whole immediately under reduced motion) | petWorld          |
| Galing!               | In the pet's own room: confetti, the pet celebrates, three stat tiles count up 150ms apart                                                                                        | petWorld          |
| Loading               | Three paw beans bounce in turn; a tip cross-fades every four seconds                                                                                                              | flow              |
| Skeleton              | A light band slides across cloud blocks                                                                                                                                           | All but emergency |
| Popover, menu, dialog | Scales from 97% at the trigger; 200ms in, 150ms out                                                                                                                               | All but emergency |
| Switch                | The knob slides                                                                                                                                                                   | All but emergency |
| Changing places       | The new screen settles in from 60% opacity in 160ms (`animate-screen-in`)                                                                                                         | All but emergency |

### Reduced motion

`<MotionPreferences>` wraps the app shell. It always follows the device setting, and the in-app setting (`updatePreferences({ reduceMotion: true })`) turns motion down even when the device doesn't. Motion reads it from `MotionConfig`; CSS uses the `reduce-motion:` variant, which covers both (it matches `prefers-reduced-motion` and `[data-reduce-motion]` on `<html>`). Never use Tailwind's `motion-reduce:`, which only knows the device's.

With reduced motion: fades only. No loops, no confetti, no step slides; the progress bar jumps, the switch knob jumps, stat tiles show their final number, and the press is instant. No animation carries information that isn't also in text.

## Components

### Buttons

[`button.tsx`](../src/components/ui/button.tsx): Fredoka 600, a 2px border, and the `edge` utility on every pressable variant.

| Variant       | Face        | Label       | Edge             | Use                                                              |
| ------------- | ----------- | ----------- | ---------------- | ---------------------------------------------------------------- |
| `default`     | `ube`       | White       | `ube-edge`       | The one main action on a screen                                  |
| `secondary`   | `ube-tint`  | `ube-ink`   | `ube-tint-edge`  | Every other action. Tonal, on a shallow 3px edge                 |
| `outline`     | `snow`      | `ube-ink`   | `line-edge`      | A second action over a picture or the canvas. 2px `line` border  |
| `success`     | `calamansi` | `ink`       | `calamansi-edge` | Confirming something is done: "Mark as given", "Yes, all better" |
| `ghost`       | None        | `ink`       | None             | Icon buttons and toolbars. The one flat button                   |
| `destructive` | `snow`      | `ink`       | `ink`            | Deletes, always followed by a confirmation. 2px `ink` border     |
| `emergency`   | `gumamela`  | White, 24px | `gumamela-edge`  | "Go to a vet now" only                                           |
| `link`        | None        | `ube`       | None             | Inline links that act like buttons                               |

`secondary` is tonal so the screen's one `default` button stays the loudest thing on it (ube-ink on ube-tint is 7.8:1). `success` is not a second primary: it appears inside a dialog or on a row, never beside a `default` button of the same size.

| Size               | Height | Radius | Edge | Label |
| ------------------ | ------ | ------ | ---- | ----- |
| `xs` / `icon-xs`   | 32     | 12     | 2px  | 14    |
| `sm` / `icon-sm`   | 40     | 12     | 3px  | 15    |
| `default` / `icon` | 48     | 16     | 4px  | 17    |
| `lg` / `icon-lg`   | 56     | 18     | 5px  | 18    |

- **Touch targets** on phones are `default` or larger; `xs` is for dense desktop toolbars.
- **Links that look like buttons:** put `buttonVariants({ variant, size })` on the `<Link>`, never a button inside a link. It merges with `cn`, so the variant's border and the emergency size win over the base classes exactly as on `<Button>`.
- **Saving:** the button keeps its width and shows the white `PawLoader` in place of its label, and can't be pressed twice.
- **Deletes:** `destructive` plus a confirmation dialog ([`alert-dialog.tsx`](../src/components/ui/alert-dialog.tsx)) that names what will go and confirms with a second `destructive` button. Never gumamela. The dialog is a centred card on desktop and a bottom sheet on phones, on a 40% ink scrim; it traps focus and closes on Escape.

### Choices

- **Option card** ([`option-card.tsx`](../src/components/ui/option-card.tsx), `OptionCard`, `OptionList`, `Tick`): a full-width answer on a native checkbox or radio. At least 56px tall, 16px radius, 2px `line` border on a 4px `line-edge`. Picked: `ube` border and edge, `ube-tint` fill, `ube-ink` text and a filled box with a white tick, so the state never rests on colour. The box is outlined in `input` (3.5:1). Disabled: `cloud` face, `muted` text, no edge. The invisible native input covers the whole card, so a tap anywhere lands on it and Space, arrow keys and form semantics work as usual; the card sinks when that input is pressed (`peer-active:`), since the edge's own `:active` never reaches it. Use it for every question in a flow. Red-flag questions use `tone="alert"`: picked, they turn `gumamela-tint` with a `gumamela` border and box and ink text, never ube, which reads as a good answer; a line under the list says "This needs a vet now", and continuing goes straight to the emergency screen. The urgent signs are one column on every screen; their number shortcuts show only where there's a keyboard (`pointer-fine:`).
- **Chip** ([`chip.ts`](../src/components/ui/chip.ts): `CHIP`, `CHIP_IDLE`, `CHIP_PICKED`, `CHIP_INTERACTIVE`): 40px, round, 2px border on a 2px edge. Picked like an option card. For filters, the pet switcher and toggles; compose with `peer-checked:`, `aria-pressed:` or `aria-current`.
- **Choice pills** ([`choice-pills.tsx`](../src/components/ui/choice-pills.tsx)): chips on native radios, for picking one of a few short options inside a form.
- **Switch** ([`switch.tsx`](../src/components/ui/switch.tsx), `SwitchTrack`): drawn after a native `<input type="checkbox" role="switch" className="peer sr-only">` in the same label. A 52 × 32 track; off is `cloud` with an `input` border and a `muted` knob, on is `ube` with a white knob carrying a tick. The knob slides on a quick ease-out, without overshoot.
- **Segmented control** ([`segmented.tsx`](../src/components/ui/segmented.tsx)): two to four views in one `cloud` pill; the picked one sits on a white tile on a 2px edge with `ube-ink` text. Each option is a link that sets a search parameter, so it works without JavaScript and survives a reload. The tile slides to the option pressed at once (`layoutId`, the `snappy` spring), before the next view has loaded. Used for Records' views and the Journal's filters.

### Fields

[`field.ts`](../src/components/ui/field.ts): `FIELD`, `TEXTAREA`, `FIELD_LABEL`, `FIELD_HINT`. A field is 52px, 16px radius, `cloud` fill and a 2px `input` border. Focus turns the border `ube`, the fill `snow`, and draws the ring. The label sits above in Nunito 800, a hint below in `muted`. **Errors** keep an `ink` border (`aria-invalid`) with an alert icon beside a message that says what to fix: never red, never colour alone.

### Progress

[`progress.tsx`](../src/components/ui/progress.tsx): `role="progressbar"` with a label and a text value ("Step 2 of 5"). `lg` is 16px, the flow shell's bar, with a lighter stripe along the top of its fill; `sm` is 10px, for rows. Tones `ube`, `calamansi`, `mango`. The fill slides with `translateX` inside a clipped `line` track. `startSliver` shows a sliver at zero so a flow's first step already reads as begun; only the flow shell sets it, since on a count like "0 of 1 given" a sliver would lie.

### Surfaces

- **Card** ([`card.tsx`](../src/components/ui/card.tsx)): a `surface` (white, 20px radius, `shadow-card`, no border). Titles are `type-section`. Use it for static content: a status, a recap, a rail panel.
- **Pressable card:** a card that is a link or a button adds `PRESSABLE_CARD`: the `press` squeeze and the focus ring. "Scan a card" and "Type it in" are pressable cards; a card that only shows things is never pressable.
- **Row** ([`row.tsx`](../src/components/ui/row.tsx), `Row`, `RowGroup`, `IconTile`, `Chevron`): 64px, a 40px icon tile in a job tint (`Tone`: ube, mango, papaya, calamansi, sky, cloud), a label, a caption and an optional trailing control. With `href` the whole row is a link with a chevron. Rows that belong together share one white `surface` (`RowGroup`) with 1px hairlines. A row link is named by its label alone, with the caption as its description (`aria-describedby`). Use rows for settings, reminders, medicines, history and shortcuts (the vet summary, scanning a card): a row with a chevron, never a heading, a paragraph and a button.
- **Stat tile** ([`stat-tile.tsx`](../src/components/ui/stat-tile.tsx)): a coloured 2px frame with a band on top carrying an eyebrow, and a white body with an icon and a number that counts up once on screen (in `petWorld`, without reduced motion). Screen readers hear only the final number. For Galing! and other summaries of effort, three at most.
- **Speech bubbles:** the pet never talks. It answers with its body (a hop, hearts, a happy jump), and every word on screen is the app's own: greetings on Home's plate, prompts as labels. ([`speech-bubble.tsx`](../src/components/design/speech-bubble.tsx) is left only for the landing page's phone mock.)
- **Pet photo** ([`pet-photo.tsx`](../src/components/pets/pet-photo.tsx)): a round photo of the pet on `ube-tint` with a 2px white halo, at 28, 36, 44 or 64px, wherever a pet is named: the sidebar, Home's pet chip and its menu, the pet chips. Photos live in the private bucket, so the server signs a link for each (`getPetPhotoUrls`, one hour) and nothing keeps it in the browser. It is decorative (`alt=""`); the name beside it carries the meaning. Without a photo, or when it fails to load, it shows the pet's own avatar, head and shoulders, when the screen passes the pet's traits (the sidebar, the pet menu and the top bar do): the face crop of the pet's Rive still, happy and well (a name tag, not a health report). Until the still is ready the circle shows only its `ube-tint` ground, never a stand-in. Where the scene can't draw the pet (Simple pet, no WebGL2), it shows the drawn pet instead, framed by `portraitFrame` so its head and ears fill the circle with the collar just showing, for standing and seated figures alike. Elsewhere it shows a faceless silhouette of the species in the pet's coat on `cloud`: a round head with soft hanging ears for a dog, two pointed ears for a cat, no eyes, nose or mouth. A light coat gets a 2px `line-edge` outline so white and cream still show on `cloud`; the ears take a second tone, darker than the coat or lighter on a very dark one. The sample pets have no photos, so the demo shows their avatars.
- **Colour picker** ([`color-picker.tsx`](../src/components/avatar/color-picker.tsx)): the avatar editor's colours, never the browser's colour dialog. A chunky swatch button (the colour, its name or "Custom", a chevron) opens a panel in place, not a pop-up: natural swatches (coat or eye colours, each named for screen readers, the picked one with an ube ring and a check) and two sliders, Shade and Colour, with a white thumb ringed in ube on a track that shows the colours it runs through.
- **Twin reveal and photo comparison** ([`reveal-step.tsx`](../src/components/onboarding/reveal-step.tsx), [`twin-reveal-sequence.ts`](../src/components/onboarding/twin-reveal-sequence.ts), [`profile-avatar-editor.tsx`](<../src/app/(app)/settings/pets/[petId]/avatar/profile-avatar-editor.tsx>)): during onboarding, the pet's photo sits in a `Polaroid` (`shadow-polaroid`) with a calm `<Skeleton>` shimmer while traits load, then sits side by side beside the living twin in a `rounded-stage bg-wall/55` card as progressive `AvatarTraits` updates build the twin in five 280ms beats (`body` → `coat` → `ears` → `tail` → `wag`, updating the Rive `Pet` view model and SVG fallback alike) before ending with `mood: happy`, `celebrate()` and `<Confetti />`. Under reduced motion the twin appears whole immediately with no timers or confetti. Up to five clickable found-trait pills (`describeFoundTraits`, using `CHIP_INTERACTIVE` with `outline-solid` focus rings) jump straight into the matching `TraitEditor` tab (`coat` or `shape`) and focus that part (`data-trait-part`). Both the onboarding editor and `/settings/pets/[petId]/avatar` offer a `"Compare with photo"` toggle chip (`aria-pressed`) when a saved photo exists, showing the `Polaroid` side by side with `<PetAvatar />` using `useMoodTransition("gentle")` (omitted cleanly when no photo exists).
- **Home's stage and shared room decor** ([`pet-stage.tsx`](../src/components/home/pet-stage.tsx), [`room-art.tsx`](../src/components/home/room-art.tsx)): the pet's own room is drawn flat through shared `RoomDecor` (`variant="home" | "galing"`, reused by [`galing-celebration.tsx`](../src/components/recovery/galing-celebration.tsx)): a capiz window with four-part Manila-time ambient lighting (`RoomLighting`: `morning`, `midday`, `golden`, `evening` via `RoomAmbientLight` and `roomLightingAt(now)`, flat geometric token fills with no gradients or blur), a plant, the wooden floor, the banig mat the pet stands on, a `FoodBowl` (`full`, `half`, `untouched` via `bowlFromEating`) driven by today's daily check or latest recovery check-in eating answer (linking to `#daily-check` on calm days or `/recovery` during a plan), and a `KeepsakeShelf` rendering earned recovery keepsakes (`medal`, `star`, `cup` from [`keepsakes.ts`](../src/lib/recovery/keepsakes.ts)) that link to their finished recovery recaps or plans. The `WallPolaroid` shows the pet's **profile photo only** (never a check or wound photo, falling back cleanly to a flat SVG portrait when absent or on load error) and sits outside the `aria-hidden` decorative layer as a labelled link to `/settings/pets/[petId]/avatar`, alongside the interactive keepsake shelf and food bowl. A `"Compare with photo"` toggle opens `PhotoComparePopover` (saved profile photo or calm `"No photo yet"` fallback beside the living twin, `useMoodTransition("snappy")`, closes via button or Escape, respects reduced motion, preserves `avatarLabel`). Everything is sized by the stage's own width (`cqw`), so the room reads the same on a phone and on desktop. Over the room: a `snow` plate with the greeting and the page's `<h1>` ("Magandang umaga" over "Bantay's room"), and the araw streak at the top right. The plate only greets: the top bar (phones) and the sidebar (desktop) switch pets. The pet is a button ("Pet Bantay") and never talks: it crouches on press (80ms) and hops when released, up in 160ms easing out and down in 120ms accelerating, with a small squash on landing; a drawn ube heart rises 56px and fades on its own layer, so it doesn't hop with the body; and every third tap it jumps for joy (`celebrate()`). A newer tap takes over the hop, and an older one stops rather than leaving the pet in the air. With reduced motion it doesn't hop and the hearts only fade. In emergency mode (`MOOD_RULES.emergency.avatar === false`), both the room decor and the avatar hide completely. Phones show the room as a rounded stage (20:19) inset on the canvas, with the state card and today's list as white cards under it; from 768px it is framed at 16:10 above the panel, with smaller room pieces and pet for the wide shape; from 1280px it takes the main column at the screen's height, sticky beside the panel (narrower desktops would squeeze it to a strip).
- **Home's state card:** first in the sheet on phones, first in the panel on desktop. While a recovery plan runs it is the plan itself ([`recovery-card.tsx`](../src/components/home/recovery-card.tsx)): the urgency badge, the plan's title, the same healing track the Recovery screen draws, small ([`HealingTrack`](../src/components/recovery/healing-timeline.tsx): solid `calamansi` up to today and dotted after, trend arrows on done check-ins, the next one `ube`, the flag at the end; it only shows) beside "Day 3 of 4" in text, what's next, and one button: "Check in" once it's due, otherwise "See the plan" (with "See the plan" as a text link beside "Check in"). The streak stays in the room, never on this medical card. Otherwise [`status-card.tsx`](../src/components/home/status-card.tsx) says the latest check or a quiet day once, with one button. Then today's doses and the next reminders as one plain list.
- **Journal entries:** under a `type-section` month heading, each entry is a white card beside a small day tile (weekday over date, Manila time), with a thin rail joining the tiles through the month. The card has a tinted icon tile for the kind (the kind is also read out), the title, the day as a caption, the urgency badge when there is one, and a line that never repeats the title. Checks open their result, done check-ins their comparison, records their details; a recovery's start and end open nothing of their own.
- **Records:** what's due next leads, as a `sky-tint` card whose heading is the reminder itself beside a tear-off date; then Coming up or History (a third view, Calendar, on phones). Records lists only record reminders (vaccines, deworming, wellness visits); a recovery's check-ins and doses stay with the recovery. From 1024px the side panel holds the calendar; scanning a card and the vet summary are two shortcut rows, rendered once and placed by the grid (after the list on phones, under the calendar on desktop). Under its grid the calendar lists the month's due items in words; a month with nothing due says so and offers "Next: Wed, Dec 23", which jumps to that month.

### Rewards

- **Streak badge** ([`streak-badge.tsx`](../src/components/design/streak-badge.tsx)): the araw sun ("araw" is both sun and day) sitting a little proud of a white pill with a `mango-tint` border, then the days in Fredoka: "3 araw", or "3-day streak" with Filipino touches off. It counts days in a row with every dose given and lives in the pet's world (Home's room, the recovery plan), never on a result. When the number grows, the old number rolls up and out as the new one rolls in, and the sun's rays turn one step (both on the `snappy` spring). Screen readers hear what it counts ("3 days in a row with every dose given"). Never shown at zero, and a broken streak is never mentioned.
- **Araw and trophy** ([`reward-art.tsx`](../src/components/design/reward-art.tsx)): flat inline SVG from the tokens. The araw ("sun" and "day") stands for a streak; the trophy belongs to the Galing! celebration. Decorative: the text beside them carries the meaning.
- **Confetti** ([`confetti.tsx`](../src/components/design/confetti.tsx)): forty flat pieces in the five job colours, falling for about 1.2s with the Web Animations API (`transform` and `opacity` only), `aria-hidden`, drawn once and removed. Bump `fire` to play it again. It only plays in `petWorld` without reduced motion; the headline carries the moment otherwise.
- **Confirm banner** ([`confirm-banner.tsx`](../src/components/ui/confirm-banner.tsx)): the footer confirmation, a `calamansi-tint` bar rising from the bottom with a tick and two words ("Saved!"), announced politely. It only says something went through; it never judges.

### Recovery

A recovery is time passing: check-ins on fixed days, doses every day and a hoped-for end. The screen shows that as a calendar of healing, not a path of lessons.

- **Next up** ([`next-up-card.tsx`](../src/components/recovery/next-up-card.tsx)): the screen's one primary button on an `ube-tint` card with no border. Its heading is the check-in itself ("Day 4 check-in"), with when it's due and **Check in** (a late one "was due", never "missed"). An owner's check-in that hasn't opened yet says "Opens Tomorrow, 9:00 AM" with a quiet "Worried now? Start a check" link instead, since scheduled check-ins stay locked until their time; the demo can check in any time. When every check-in is answered it offers **All better** (`success`), which opens "Mark the recovery as done?".
- **Healing timeline** ([`healing-timeline.tsx`](../src/components/recovery/healing-timeline.tsx), [`timeline-model.ts`](../src/components/recovery/timeline-model.ts)): one 8px track across the whole column, from the day the plan started to its last check-in, with the **All better** flag after it. Its scale is days, so check-ins on days 2, 5 and 11 sit at true distances; only neighbours too close for their labels are nudged apart.
  - The part behind today is solid `calamansi`; the part ahead is a dotted `line-edge`.
  - **Stops** are 28px. Done: `calamansi` with the trend's arrow (better up, about the same right, worse down, never red) or a tick. Next: `ube` with an `ube-tint` ring, the one stop that pulses once. Upcoming: white with a `line-edge` ring. Skipped: a dashed ring, labelled "Skipped". The day sits under each in Fredoka with tabular numbers, then a caption.
  - **Today** is a pin carrying the pet's photo or silhouette: the pet stands at today.
  - **Long plans.** A phone draws at most three check-ins full size and a wide track seven; past that only the start, the newest answer, the next check-in and the last are full size and the rest are small dots (6px on a phone, 10px where there's room), so the track never scrolls sideways. The track's own width picks the layout (a container query at 36rem).
  - A full-size stop with somewhere to go is a link (done to its result, next to the check-in) that presses to 96%; dots aren't links, since every check-in is in the Journal too. The flag is a 44px pressable chip on a 2px `mango-edge`.
  - **One moment a load.** The solid part fills once and the next stop pulses once. Coming back from a check-in's result, that check-in's stop pops in instead, and nothing pulses.
- **This week** ([`dose-week.tsx`](../src/components/recovery/dose-week.tsx), [`dose-week-model.ts`](../src/components/recovery/dose-week-model.ts)): a table with a row per dose time and a column per day, Monday to Sunday, today's letter on an `ube-tint` disc. Given: a `calamansi` dot with a tick. Today's: an `ube` ring on a 2px edge, the one cell that can be tapped; tapping marks it as given and tapping again undoes it. An earlier one nobody marked: a dashed `input` ring ("Not marked", never "missed"). Still to come: a faint dot. A key under the table names the three shapes. Each button's name carries the medicine, the day and the time, since two medicines can share a time. The reward happens where the dose was marked (the tick pops, the row's araw and the streak's flame pulse once) and screen readers hear "Given"; nothing covers the screen.
- **The rail** (from 1024px): the watch-for list on a `cloud` block, always in full; **Medicines from your vet**, exactly as entered, with today's doses as rows; **For the vet**; and a quiet "Stop the plan". On phones the order is Next up, the timeline, the watch-for list, this week, medicines, the vet summary. A dose can be marked on today's circle in the grid or by its labelled **Mark as given** button under the medicine, a quiet secondary button so it never competes with **Check in**.

### Loading and empty

- **Paw loader** ([`paw-loader.tsx`](../src/components/design/paw-loader.tsx)): three toe beans bouncing in turn, with a `role="status"` label for screen readers (`showLabel` shows it too; `tone="white"` for an ube button). Never a bare spinner.
- **Loading tips** ([`loading-tips.tsx`](../src/components/design/loading-tips.tsx)): one product tip at a time, cross-fading every four seconds. Tips are about using the app, never about care.
- **Skeleton** ([`skeleton.tsx`](../src/components/ui/skeleton.tsx)): chunky `cloud` blocks in the shape of the screen to come, with a sliding highlight. Hidden from screen readers.
- **Route loading** ([`route-loading.tsx`](../src/components/design/route-loading.tsx)): skeletons in one of four shapes (`room`, `timeline`, `flow`, `list`), invisible for the first 300ms so a quick navigation never flashes them, then fading in. Its label is for screen readers only.
- **Empty state** ([`empty-state.tsx`](../src/components/design/empty-state.tsx)): a picture (the pet at about 120px through `<PetAvatar>`'s own props, or the w-paw's four beans resting in an ube-tint circle when the screen passes none), one short line and one button, in a white card. The line is a prompt, never health information.

## Shells and navigation

There are two shells. The **app shell** frames every signed-in screen; the **flow shell** takes over the whole screen for a guided task.

### The app shell

[`app-shell.tsx`](../src/components/shell/app-shell.tsx) puts three layouts together, each shown only at its own size, so phone and desktop are separate designs, never one stretched. A skip link comes first.

| Size                         | Navigation                                                                                                                                                                  | File                                                                                                             |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Phone and tablet, under 1024 | A white bar floating off the screen's edges (`shadow-float`): five places with labels, Check raised above it; a top bar with the pet switch, the Settings gear and Sign out | [`bottom-nav.tsx`](../src/components/shell/bottom-nav.tsx), [`top-bar.tsx`](../src/components/shell/top-bar.tsx) |
| Desktop, 1024 up             | A 256px white sidebar with a 1px right hairline: wordmark, places, your pets                                                                                                | [`app-sidebar.tsx`](../src/components/shell/app-sidebar.tsx)                                                     |

- **The places** live in [`nav-items.ts`](../src/components/shell/nav-items.ts): Home, Check, Recovery, Journal, Records and Settings on desktop, in the order of the care loop; Home, Records, the raised Check, Recovery and Journal on phones and tablets, with Settings as the gear in the top bar. Recovery is a place of its own so a plan is never hidden behind Home. Each has the same name everywhere, and each landmark is named "Main" (only one shows at a time). The vet summary counts as Records (`also`), so a place is always lit.
- **Labels only.** There are no place captions; the room story lives in the screens themselves. On the sidebar the labels are 15px Nunito 800 in sentence case: nothing in the navigation is uppercase.
- **The current place** has an `ube-tint` pill, `ube-ink` text and the filled weight of its icon, and is never filled solid. On phones the current tab's filled icon sits on a tinted pill and its label turns `ube-ink`, so it doesn't rely on colour.
- **The top bar** sits on the canvas and blurs what scrolls under it. On the left is the pet the screen is about (its face, its name and a chevron), which opens the menu of pets: one switch, in the same place on every screen, in place of a pet chip per page. Switching stays in the section (Records stays Records), anywhere else it goes to that pet's Home. On an emergency screen it shows the wordmark instead, since the pet steps aside there. On the right, Settings and Sign out (or the demo's chip) are round white chips.
- **The raised Check** on phones is a 60px ube disc on a 4px `ube-edge`, rising above the floating bar: the product's "something is wrong" button, the most tactile thing on the phone.
- **Switching answers the tap at once.** [`use-current-nav.ts`](../src/components/shell/use-current-nav.ts) marks the pressed place as current until the pathname changes, so the indicator moves on press, not when the next page has loaded. On phones the pill slides to the new tab (`layoutId`, the `snappy` spring, instant in an emergency and with reduced motion); the sidebar swaps at once.
- **The sidebar folds into an 80px rail** of place icons and pet faces, from a round chevron tab on its right edge (always shown when folded, on hover or focus when open; the choice is remembered in `localStorage`). The rail narrows in 240ms with the strong ease-out while labels fade in 150ms, so text never squeezes; the wordmark fades out in 100ms before the w-paw fades in, so the two never overlap. With reduced motion it switches at once. The current place sits on one `ube-tint` pill that slides between places (`layoutId`). The sidebar's own scrollbar is hidden, and the page keeps a thin, stable scrollbar (`scrollbar-gutter: stable`) so screens don't jump sideways.
- **On an emergency screen the navigation steps back** (the `emergency:` variant): the raised Check lies flat like the other tabs, the current place turns `cloud`, and the demo card and chip hide. It stays on screen as the way out, while "Go to a vet now" is the one clear action.
- **Your pets** ([`sidebar-pets.tsx`](../src/components/shell/sidebar-pets.tsx)) on desktop lists the pets with their photo, breed and age, then "Add a pet". The pet on screen is picked quietly, with a `line` border on `cloud` and an ube tick, so the current place stays the sidebar's one ube marker. On an emergency screen the faces hide. Switching keeps the section, through the `pet` search parameter. On smaller screens every section uses the same pet chip and menu ([`pet-switcher.tsx`](../src/components/shell/pet-switcher.tsx) renders Home's `PetMenu`), so there is one way to switch pets.
- **The demo** says so once, never as a banner: on desktop a quiet `cloud` card at the sidebar's foot ("Sample pets", "Nothing you do here is saved." and **Create an account**), which becomes a small "Demo" pill linking to sign-up when the sidebar is folded, on phones and tablets a "Sample pets" chip in the top bar ([`demo-chip.tsx`](../src/components/shell/demo-chip.tsx)) that opens the same choices plus Leave demo. Both are a `region` named "Demo" and step aside on an emergency screen.

### The Lambing shell (in progress)

The signed-in app is being redesigned screen by screen as **Lambing**: the pet's portrait on warm paper, with one white panel or sheet beside it. Until every screen is ready it sits behind a cookie, so the released app keeps the shell above. Visit `/look/lambing` to switch it on and `/look/classic` to switch back ([`route.ts`](../src/app/look/[look]/route.ts) sets `pawgaling-look`; [`get-look.ts`](../src/lib/design/get-look.ts) reads it in the app layout and on Today). Every signed-in screen has its new-look version, each built to match a phone and a desktop sketch; the end-to-end tests run the classic look.

- **Colour.** The pet holds the colour and the UI stays neutral. The ground is flat `paper` (#F6F1EA), with `paper-line` hairlines, `paper-muted` small secondary text and `paper-faint` for large secondary text on white only (3.4:1). Ube is the one accent: the main action, the progress track, the current place, links, focus rings and the wordmark's paw. Health colours appear only where health is stated, always with their icon and label ([`urgency-note.tsx`](../src/components/design/urgency-note.tsx)). `heart` is for petting hearts only.
- **The name** is set huge in a dark shade of the pet's own coat: [`coatInk`](../src/lib/design/coat-ink.ts) keeps the coat's hue in OKLCH, caps its chroma and darkens it until it passes 4.5:1 on paper. Black, white and grey coats use ink.
- **The frame** ([`lambing-shell.tsx`](../src/components/lambing/lambing-shell.tsx)): a top row (the wordmark, the pets as faces on phones and named pills from 768px, the account button) and a floating white dock (Today, Story, Records, then an ink Check for the pet on screen, so it never competes with the screen's one ube action). On desktop Today the panel docks right and sets `--stage-inset` (from `data-today-panel`), so the row and the dock centre on the stage beside it.
- **Today** ([`pet-portrait.tsx`](../src/components/lambing/pet-portrait.tsx), [`today-panel.tsx`](../src/components/lambing/today-panel.tsx)): the name as the page heading, the live pet in front with its ears over the letters, then the panel (desktop) or sheet (phone): the recovery's day, the healing track, the urgency with the next check-in, one button, then today's doses and what's coming up. Petting is the one interaction: hearts rise and fade, the pet hops, every third pat it jumps for joy; with reduced motion the hearts only fade.
- **Places** (Story, Records, Recovery, Settings) stand the pet on the stage ([`place-stage.tsx`](../src/components/lambing/place-stage.tsx)) and put the place itself in one white [`Panel`](../src/components/lambing/panel.tsx): a sheet under the stage on phones, docked right on desktop (`--stage-inset`, 484px). Inside it everything sits straight on the white, as rows and hairlines ([`rows.tsx`](../src/components/lambing/rows.tsx), [`panel-parts.tsx`](../src/components/lambing/panel-parts.tsx)), never cards inside cards.
- **Flows** (the check, check-ins, onboarding and every form) keep the flow shell, with the question in the panel and the flow's pet standing in front of its name on the desktop stage. A step with something to look at (the clip being filmed, the body being tapped, the scanned card, the breath dial) puts it on the stage with [`FlowStage`](../src/components/lambing/flow-stage.tsx) and the pet steps off; phones carry it in the step's own column. The pet details, the avatar editor and the breath count are flows here too.
- **Results** (the check result, the check-in result, the vet summary) use the results mood: the urgency as a big note with its icon, label and colour, the disclaimer built into the page in a quiet box, the clip's moments as a film strip ([`result-film.tsx`](../src/components/lambing/result-film.tsx)) and the voice note as a player. The pet never speaks a result.
- **Fields** are `LAMBING_FIELD` and `LAMBING_TEXTAREA` ([`field.ts`](../src/components/ui/field.ts)): white, a 2px `input` rim drawn inside, an ube rim and soft glow on focus. Two or three short options are one segmented control (`ChoicePills segmented`). Quiet notes sit in `paper` boxes. Deletes are one full-width ink button (`ConfirmDeleteButton wide`) that still asks first.
- **The breath count** shows the danger signs first ("Yes" goes straight to emergency mode), then one tap circle whose ring runs down over 30 seconds once the first breath is tapped. The result is a number and an urgency note, never "normal".
- **Galing!** ([`galing-view.tsx`](../src/components/lambing/galing-view.tsx)) and the **reveal** in onboarding stand the pet in front of its name in the pet's-world mood.
- **Loading** keeps the current pet's name, pale in `paper-deep`, where the portrait will stand, with paper skeleton blocks in the panel, so nothing moves when the page arrives ([`route-loading.tsx`](../src/components/design/route-loading.tsx)).
- **A missing page** ([`lost-page.tsx`](../src/components/lambing/lost-page.tsx)) sets a pale 404 large, with the owner's pet (the sample dog outside the app) standing in front of it, one line and **Go home**.
- **Emergency** turns the ground white and hides the pets, the dock and the pet; flows keep their own header (`in-flow:hidden`).

### The page

[`page.tsx`](../src/components/shell/page.tsx): `<Page mood title description? action? heading? wide?>`. A `type-title` heading with the screen's one main action on the same line, an optional description only when it says something the title doesn't, and a 672px column. Every page sits in the same 1200px frame with its column on the frame's left edge, so headings line up from screen to screen. `wide` is 1024px, for screens with a rail; `wide="full"` fills the frame, so the main column and its rail leave no empty margins at 1440. `heading` replaces the title row on a screen whose title shares its line with badges (Recovery); it renders the `<h1>` itself. The bottom padding clears the phone's bottom bar.

### The flow shell

[`flow-shell.tsx`](../src/components/shell/flow-shell.tsx): `FlowShell`, `FlowQuestion`, `FlowFooter`. The guided screen, after a Duolingo lesson:

- **Top:** a close button, a back arrow when `onBack` is set, and the thick progress bar, with an optional `aside` (the pet's name), spanning the question's column so they share its left edge on desktop. The close button leaves the flow; with `confirmClose` it asks first, with the `destructive` dialog, once something has been entered. Back lives up here so the bottom bar keeps one main button where the thumb rests.
- **Middle:** one `FlowQuestion` in a centred 600px column: its `type-question` heading, an optional line and its answers. A new `stepKey` slides the question in from the side the owner is heading and moves focus to its heading. Inside `AnimatePresence` (mode `wait`) the old question first slides out the other way in 150ms, so entrances and exits are paired and the exit is quicker.
- **Bottom:** a sticky `FlowFooter` over a hairline, blurring what scrolls under it, holding the one main button (and Skip where a step can be skipped). One button fills the column on every screen; two share a row from 768px.
- **Direction** (+1 forward, −1 back) is computed while rendering, by comparing the progress value with the previous one held in state, not in an effect, so the new question already knows which side to enter from on its first frame.
- **The navigation hides.** `FlowShell` renders `data-flow-shell`, and the sidebar, top bar and bottom bar carry `in-flow:hidden`. The `in-flow:` variant matches while `:root` has a `[data-flow-shell]` outside `[data-preview]`, so no route needs to opt in. An emergency screen never renders inside a flow shell, so the navigation comes back there.
- **Mood:** `flow` for questions, `petWorld` for the reveal and celebrations.

Flows: onboarding, `/check`, `/recovery/check-in`, `/recovery/new`, `/recovery/medicines/new`, `/records/new`, `/records/scan` and `/records/[id]/edit`.

## Icons and illustration

- **Utility icons:** Lucide and the app's own line icons in [`place-icons.tsx`](../src/components/icons/place-icons.tsx): 24px, a 2px stroke, round caps and joins, in the current text colour, decorative (whatever holds them carries the name).
- **Place icons:** the five places are one family on the same grid, drawn in the current text colour: a house with a paw-print door (Home; three toe beans, since four merge at 24px), a stethoscope (Check), a bandage lying corner to corner (Recovery), a book with a ribbon (Journal), a folder with a tab (Records) and a gear (Settings). Each has two weights. The line weight is for places you aren't in, in `muted`. The `filled` weight is the same silhouette solid with its details knocked out, for the current place (the details are painted in `--icon-knockout`, the colour behind the icon, which the holder sets; an SVG mask drew nothing in our target browsers), in `ube-ink` (`ink` on an emergency screen). Colour comes from state, never from the icon, so the navigation shows one hue at a time. The raised Check keeps the white line stethoscope on ube.
- **Illustration:** flat fills, at most three tones per object, flat colour bands for skies, one light direction (top-left), no outlines in the room art, drawn as inline SVG from the tokens. Local details drawn simply: a capiz window, a banig weave, a mango tree, sari-sari rooftops.
- **Reward art:** the araw, the trophy and confetti (see Rewards).
- No emoji anywhere.

## System states

| State         | Pattern                                                                                                                                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route loading | Each section under `(app)` has a `loading.tsx` rendering `RouteLoading`: `room` for Home, `timeline` for Recovery, `flow` for the check, `list` for the Journal, Records, Settings and the vet summary, each with a label such as "Loading your records" |
| Waiting on AI | The loading screen: the avatar, a checklist that ticks with the paw loader in a polite live region, and a product tip that changes every four seconds                                                                                                    |
| Empty         | The empty state: the pet, one line and one button ("No records yet" with **Add a record**)                                                                                                                                                               |
| Error         | A calm message in a bordered card with **Try again**. No pet, no motion: something went wrong                                                                                                                                                            |
| Saving        | The button keeps its width and shows the paw loader; it can't be pressed twice                                                                                                                                                                           |
| Saved         | The footer confirmation in a flow, or a small banner outside one                                                                                                                                                                                         |
| Not found     | "This page isn't here" and **Go home**; the wordmark only outside the app, since inside it the shell already has one                                                                                                                                     |

## Accessibility

Every text pair in the contrast table passes WCAG 2.2 AA.

- **Borders.** `line` on white is 1.3:1. That's fine for cards and for buttons whose label already says what they are, and not where the outline is the only sign of a control: fields, checkbox boxes and radio dots use `input` (3.5:1), and every option card contains such a box. Under `prefers-contrast: more`, `line` and `line-edge` become `input`, so every 2px border outlines and the timeline's rings and dots reach 3.5:1.
- **State without colour.** A picked option has a filled, ticked box; the current place has a border; a switch's knob carries a tick; a done timeline stop carries its trend's arrow or a tick, and a skipped one is dashed and labelled; a given dose is ticked; urgency keeps its icon and exact label.
- **Keyboard and screen readers.** Option cards, chips, pills and switches stay on native inputs. Each flow step moves focus to its heading. The progress bar has `role="progressbar"` and a text value. Loading steps keep their polite live region. Confetti, the paw loader's beans, and the timeline's track and today pin are `aria-hidden`; the timeline is an ordered list whose stops name their state, with "Day 3 of 4" as real text. Tap-to-point on the avatar always comes with its own list of regions.
- **Targets.** Every control is 44px or taller; the default button is 48px.
- **Hover** effects sit behind `(hover: hover) and (pointer: fine)`, so phones never get a stuck hover.
- **Motion** has a `reduce-motion:` form everywhere, and no animation carries information that isn't also in text.

## Copy

- Labels are short and verb-first, in sentence case: "Start a check", "See the plan", "Check in", "Vet summary", "Add a medicine". The sentence that explains moves to the line above the button.
- Warm, short and specific. Filipino touches in greetings and celebrations ("Magandang hapon", "Galing!", "Sige!", "araw"), plain English for anything medical.
- Health information is written in the app's neutral voice. The pet never speaks medical results.
- No guilt: a missed dose or check-in gets a gentle nudge, never a lost streak or a sad pet. No "Oops!", no pileups of exclamation marks, no filler.

### Language

Pawgaling's voice is English with Filipino touches, and that is the default. Owners who want plain English turn the touches off in Settings (**Filipino touches**, on by default).

- **Every switchable string lives once**, in [`touches.ts`](../src/lib/copy/touches.ts), as a pair. No component writes a Filipino touch itself.

| Touch                    | With Filipino touches           | Plain English                       |
| ------------------------ | ------------------------------- | ----------------------------------- |
| Home's greeting          | Magandang umaga / hapon / gabi  | Good morning / afternoon / evening  |
| A streak, on its badge   | 3-day care streak               | 3-day care streak                   |
| The wish over a recovery | Pagaling ka, Bantay!            | Get well soon, Bantay!              |
| A finished recovery      | Galing! · Bantay is all better. | All better! · Bantay is well again. |
| Praise by name           | Galing, Bantay!                 | Well done, Bantay!                  |
| The Journal's entry      | Galing! All better              | All better!                         |
| A quick confirmation     | Sige!                           | Done!                               |

- **The English is written, not translated:** as warm and as short as the touch it stands in for.
- **What the setting never changes:** the safety disclaimers, which are always shown in both languages exactly as in `src/lib/safety/disclaimers.ts`; breed names (Aspin and Puspin are names, and keep their English explanation); the languages a voice note accepts; and reminder emails and notifications, which are English.
- **How it travels.** The setting is saved in the browser with the other preferences and mirrored to a cookie, `pawgaling-language` (one word, a year, `SameSite=Lax`, readable by scripts, nothing personal). Server pages read it with `getLanguage()` ([`language.ts`](../src/lib/copy/language.ts)); client components read the same value with `useLanguage()` from the `LanguageProvider` in the signed-in app's layout ([`language-provider.tsx`](../src/lib/copy/language-provider.tsx)), so the first render already matches and nothing flashes. Changing it writes the cookie and refreshes the route. The landing page stays static: it starts in the default voice and follows the cookie once it's running.

## What we avoid

The habits that make a screen look assembled rather than designed. Each is a rule, and a screen that breaks one gets fixed.

1. **One eyebrow a screen, and none in the navigation.** `type-eyebrow` is for a table's column heads and the one label that truly needs it. Section and card titles are `type-section` in sentence case; a line above a heading is a `type-caption` in sentence case. The sidebar's "Your pets" and the pet menu's label are 15px Nunito 800, not uppercase.
2. **A card only for a unit you can act on.** Related rows sit under a plain heading with hairline dividers; whitespace and type size carry the hierarchy, not more borders. Neighbouring blocks shouldn't look alike without a reason. Home is the pet's stage, then one state card, then today and what's coming up as one plain list; Recovery is a tinted card, a track, a table and a quiet block.
3. **One row of badges in a header,** on the title's line where there's room. On a phone a long urgency label takes its own row, and nothing else stacks under it.
4. **Colour for meaning, never decoration.** Icons in the navigation are one colour at a time. An icon tile's tint says what the row is: sky for reminders and records, papaya for a medicine, calamansi for done, mango for a reward. Settings' tiles are `cloud`, since a switch has no job colour.
5. **No dead space on desktop.** At 1440 a screen with a rail fills the space beside the sidebar (`wide="full"`, Recovery), or its column and rail sit at 1024px on the shared left edge (`wide`: Records, Settings, a check's result). No narrow column floating in white.
6. **Say the specific thing.** Use the pet's name and the real date: "No reminders for Bantay yet. Add a record to get one.", not "Nothing due soon." Labels are short and verb-first.
7. **Motion answers an action, marks progress or celebrates a real moment.** Nothing plays just because a screen opened: Home's sheet doesn't rise, a finished quest's tick doesn't pop on every visit, and a dose's tick pops only when it has just been marked.
8. **Type has rhythm.** Use the whole `type-*` scale. Numbers that matter (dates, days, doses, times) are Fredoka or carry `tabular-nums`. Captions are `muted`, body copy `ink-soft`, labels `ink`.

And one about pictures: **no stand-in art where a photo would be.** A pet without a photo gets a silhouette that says "a dog" or "a cat", not a fake portrait.

## Guardrails

These hold on every screen. A change that breaks one is a bug, however good it looks.

- Nothing in `src/lib/safety/` changes for design reasons: red-flag rules, disclaimers, the medication filter, finalisation.
- Urgency is shown through `<UrgencyBadge>` only, with `URGENCY_LABELS`.
- `MOOD_RULES.emergency` and the `[data-mood="emergency"]` rules in `globals.css` stay exactly as they are; emergency screens never render inside a flow shell.
- Disclaimers are visible wherever an AI result is, with their text untouched, the demo included.
- The watch-for list on a recovery plan ("See a vet if", "Go to a vet now if") is always visible, never folded away. A medicine's name, instructions and the line "Entered exactly as your vet prescribed. Pawgaling only reminds you; it never changes a dose." stay exactly as they are.
- Results screens stay in the `results` mood: no bounce, no confetti.
- The avatar is drawn only through its existing props and `celebrate()`, `wave()`, `eat()`. It never carries medical content; speech bubbles hold greetings, prompts and product tips only.
- `BRAND_COLORS` equals `globals.css`, and `ink`, `white` and `wall` keep their values.
- Gumamela is for emergencies only, never behind small text. White text sits only on ube.
- Every animation moves only `transform` and `opacity`, has a `reduce-motion:` fallback, and goes through `useMoodTransition` when it uses a spring.
- Consent wording is unchanged.

### What we never do

Blurred shadows · gradients, glass or glow · cards with a coloured left border · grids of icon + title + description tiles · emoji as icons · uppercase button labels · more than one primary button on a screen · hearts, leagues, gems, lost streaks or a sad mascot · a bare spinner · stock illustrations · placeholder text or invented numbers · Inter, Roboto or a system font · one radius on everything.

## Avatar

`<PetAvatar />` and `<LiveRoom />` in [`src/components/avatar/`](../src/components/avatar/) drive the pet and its five room scenes (living room, clinic corner, scrapbook nook, entryway, and backyard).

- **The pet always looks like its Rive scene** ([`public/rive/dog.riv`](../public/rive/dog.riv), [`public/rive/cat.riv`](../public/rive/cat.riv)), drawn one of two ways ([`pet-avatar.tsx`](../src/components/avatar/pet-avatar.tsx); `data-renderer` says which):
  - **Live** (`rive`, [`rive-pet.tsx`](../src/components/avatar/rive/rive-pet.tsx)): the page's main pet (`stage`) on a full-motion screen with reduced motion off. Until the scene's first frame with the pet's own traits, the pet's still from an earlier visit stands exactly where the canvas will be, so the hand-over can't be seen. With no still yet, the box stays empty and the canvas fades in (200ms). A few frames in, the live canvas is kept as the still for next time.
  - **Still** (`still`): every other pet (pet faces, the twin card, results and other calm screens, reduced motion): a picture of the scene, drawn off-screen once per look and kept on the device. Nothing shows until it's ready (`loading`), then it fades in once (240ms); a still already in memory shows at once, and a new look (a mood change) swaps the picture in place.
  - The layered **SVG pet** (`svg`: `svg-pet-avatar.tsx`, `seated-pet-avatar.tsx`, animated with Motion) is kept only for what the scene can't do: tap-to-point (its hit areas follow the drawing), the Simple pet setting, traits the scene doesn't draw ([`rivePetSupports`](../src/components/avatar/rive/pet-view-model.ts)), the design preview's `live` demos, and browsers without WebGL2 or a scene that fails to load. It never shows while a scene loads.
- **Stills** ([`still-store.ts`](../src/components/avatar/rive/still-store.ts), [`still-renderer.ts`](../src/components/avatar/rive/still-renderer.ts)): each still is keyed by the scene, its version and the pet's view model values, and kept in IndexedDB (`pawgaling-pet-stills`, the 80 newest) with a 256px face crop for the round pet photos. The version is the `.riv` file's ETag, so a new scene never shows an old still. Stills are drawn one at a time, in an idle moment and only while the tab is visible (a background tab draws no frames), at 1440px wide, with the same layout as the live canvas (contain, bottom centre, in the stage frame from [`scene-frame.ts`](../src/components/avatar/rive/scene-frame.ts)). The face crop finds the pet in the picture itself (its height and where its head is), so builds, ears and sitting all frame the same way. They hold no personal data: only the pet's look, on the owner's own device. Each scene is 3,360 units wide: the 2,400-wide stage the pet walks on, plus 480 on each side so long ears, paws and tails stay in frame while it turns at a run. Rooms are still drawn in 2D.
- **What the Rive dog draws:** the dog from the approved art with all eight ear shapes, six tails and five muzzles (each traced from its own sheet and fitted to the same rig; the rig's nose and mouth move to each muzzle, so every expression follows), the bandana (in the accessory colour) and the recovery cone (a see-through shell with the face open), and all four coats (fluffy, curly and wire fur grown along each part's outer edge in the style of the coats sheet, with the fluffy chest ruff, the curly top knot and the wire beard and brows), in any coat colours, with all 11 coat patterns and the four markings, the 12 bandage regions shrinking with `healing`, the four charms, the three builds, the stocky, slender and short-leg figures, and the sitting pose (cut from the seated sheet under the same head, with its own patterns, socks and fur, a tail that sways and a paw that waves). Its faces and motion: happy, neutral, worried and unwell idles; sleepy lids when `energy` is under 30; a curious look while `examined`; blinks; and `celebrate()` (up on its back legs), `eat()` and `wave()` (a raised paw). It draws every dressing on the sitting dog too, and the muzzle mask on all five muzzles. The **Rive cat** is drawn on the same rig, with the cat ears, tails, faces, coats, charms and the same actions.
- **Colours:** [`riveDogValues`](../src/components/avatar/rive/dog-view-model.ts) feeds the scene's `Pet` view model from the same coat maths as the SVG pet (`coatPalette`, paler as health drops). The art's shading is a multiply inside the scene, so it shades any coat. The runtime is `@rive-app/react-webgl2`, loaded only when a scene draws (live or a still); its WASM is served from our own origin. Rendering pauses while the pet is offscreen. Each `.riv` scene is fetched and parsed once per visit and shared by every pet and still ([`rive-file-cache.ts`](../src/components/avatar/rive/rive-file-cache.ts)): parsing the 11 MB dog scene blocks the main thread, so pets that mount later (Home again, the check's waiting step) reuse it. The app shell downloads the owner's pets' scenes while the browser is idle ([`warm-pet-scenes.tsx`](../src/components/avatar/warm-pet-scenes.tsx)), from any page, unless Simple pet is on, the browser asks to save data, or there is no WebGL2. Parsing waits until a pet needs the scene. Measured on a laptop GPU (Nov 30, 2026), returning to Home blocks for about 270 ms instead of 520–610 ms, and `dog.riv` downloads once instead of on each visit to Home.
- **The pointer in Home's room:** the Rive pet (dog or cat) answers the pointer anywhere in its room, not only over its own canvas. Its eyes follow the cursor, a press on the pet pokes it or pats its head, and a press anywhere else in the room walks it that way (it runs when the trip is long). The room is marked `data-pet-room`; the canvas lets the pointer through, and [`room-pointer.ts`](../src/components/avatar/rive/room-pointer.ts) places each event in the scene's own zones (the eyes' zone around the head, the floor band along the bottom of the scene). A press on the floor isn't petting, so it raises no hearts; a key press on the pet still does. On other screens the canvas takes the pointer directly.
- **Simple pet:** a Settings switch (`simplePet`, saved in this browser) that keeps the lightweight SVG pet and drawn rooms for older phones, data saving, or taste. It also skips the scene downloads and stills.
- **Moments at home** ([`pet-moments.ts`](../src/components/avatar/pet-moments.ts)): marking a dose as given queues `eat`, and a check-in that went well queues `wave`. Stored per tab in session storage and skipped with reduced motion.

### The contract

Everything outside `src/components/avatar/` builds against these props only ([`types.ts`](../src/components/avatar/types.ts)), so the renderer can swap to Rive without touching any screen. `<LiveRoom />` ([`live-room.tsx`](../src/components/avatar/live-room.tsx)) shares a matching room context contract (`framePhoto`, `bowl`, `keepsakes`, `lighting`, `nowIso`) for both the 2D `RoomDecor` layer and future Rive full-scene renderers, and steps aside completely in emergency mode.

| Prop                             | Values                                                                                   |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| `species`                        | `dog` or `cat`                                                                           |
| `coatPrimary`, `coatSecondary`   | Hex colors                                                                               |
| `pattern`                        | 0 solid … 11 custom (`AVATAR_PATTERNS` in `src/lib/types/pet.ts`)                        |
| `ears`, `tail`                   | Variant numbers per species (`AVATAR_EARS`, `AVATAR_TAILS`)                              |
| `build`                          | 0 small, 1 medium, 2 large                                                               |
| `health`, `energy`               | 0–100                                                                                    |
| `mood`                           | 0 happy, 1 neutral, 2 worried, 3 unwell                                                  |
| `bandage`                        | Body region number from `bodyRegionNumber()` (head 1 … tail 12); 0 = none                |
| `healing`                        | 0–1, how far the recovery plan has come (`healingProgress`); the bandage shrinks with it |
| `examined`                       | `true` while the AI works on a check                                                     |
| `celebrate()`, `eat()`, `wave()` | One-off actions, called through a `ref`                                                  |
| `onRegionTap(region)`            | Tap-to-point: taps on the picture report the region. Pointer only (see Behavior)         |
| `aria-label`                     | Real text for screen readers, e.g. "Bantay, looking a little worried"                    |

### The SVG pet

[`svg-pet-avatar.tsx`](../src/components/avatar/svg-pet-avatar.tsx) and [`parts/shapes.tsx`](../src/components/avatar/parts/shapes.tsx) draw the pet as a vinyl toy, in a 240 × 200 box with the body facing left:

- **Chunky shapes:** a big round head in front of a pill-shaped body, short legs, and a soft shadow on the floor.
- **Three tones on each part:** the coat, an ink shade of 8–12% where the light doesn't reach (the head's lower right, the underside, the far legs and ear, the inside of pointy ears) and a white highlight from the top left. No outlines.
- **Glossy eyes** with two highlights, a glossy nose, a white muzzle and white socks on the near legs, and a tongue when a dog is happy.
- **An ube collar with a mango tag** under the chin. It moves with the head.
- **The coat comes from the pet:** `coatPrimary` everywhere, `coatSecondary` for patches and tabby stripes, and a light belly on a patched coat. As health drops, the whole pet, legs, ears and tail included, mixes toward white.
- **Every coat keeps a readable face** ([`parts/coat.ts`](../src/components/avatar/parts/coat.ts)). On a dark coat (black, dark brown), where ink would sit under 2:1, the eyes get a light rim and the brows, lids and whiskers turn light. On a coat close to the wall (white, cream, under 1.3:1), the head's shade goes up to 12%, the tail is drawn a shade darker, and the muzzle and socks turn pure white.
- **Moods read from the face and the head:** happy smiles with blush (and a tongue on a dog); neutral has a faint, calm smile; worried raises its brows, with a wavy mouth and a sweat drop, and its head sinks a little; unwell closes its eyes halfway with lids drooping outward, a small soft frown and a drooping, tilted head. Never angry brows: an unwell pet looks tired, not cross.
- **A bandage** is a wrap around a leg and an adhesive strip elsewhere, shaded like the rest of the toy, never outlined. It shrinks as the recovery's days go by (`healing`: day N of the plan's days, from its start to its last check-in): its `bandage_heal` shape key narrows a wrap toward its middle and shrinks a patch toward its centre, at most 80% of the way. It comes off only when the plan ends, at Galing!
- **Parts turn on their joints.** Ears, head, legs, tail and the blinking lids rotate around the point where they join, given in the drawing's own units through [`pivot()`](../src/components/avatar/parts/pivot.ts). Motion ignores a plain `transformOrigin` in an SVG part's `style` (it writes its own), which would turn the part around its own middle and slide it off its root. The tail's wag starts and ends at rest, so it never snaps, and a dressing on a front leg rides on that paw when it waves.
- **The shapes keep to the hit areas** in [`parts/regions.tsx`](../src/components/avatar/parts/regions.tsx), so a tap lands on the part it looks like. Move a shape and its hit area together, or not at all.

### Behavior

- **Idles** in the pet's world. The SVG avatar breathes (slower when energy is low), blinks, and wags when happy or neutral with enough energy. On results screens it keeps only breathing and blinking.
- **Reduced motion** (the device setting or the in-app one) stops all idling.
- **Holding still** uses the `reducedMotion` and `calm` fields. The `examined` field locks selection and holds the examination pose. On the region-picking step, `regionSelection` keeps the avatar still and accepts body-region taps. The check flow owns the selected region and mirrors it to the portrait. Choosing Back or Not sure clears the visible highlight.
- **Tap-to-point** is pointer only: the SVG hit areas cannot be focused. **Any screen that passes `onRegionTap` must also provide its own accessible list of regions**, wired to the same handler, like the symptom check's "Where does it hurt?" pills (which also show the selection and offer "Not sure").
- **Steps aside** on emergency screens: it renders nothing inside `<ScreenMood mood="emergency">`.
- **Never delivers medical results.** It only reacts; results are written in the app's neutral voice.

### From app data to props

[`use-pet-state.ts`](../src/components/avatar/use-pet-state.ts) is the only place that decides how the avatar looks (`derivePetState`, or the `usePetState` hook):

| Situation                                 | Health, energy, mood                                                                                     | Bandage         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| Active recovery plan                      | Set by the plan's urgency; the latest check-in's trend moves health ±15; energy from the check-in answer | Affected region |
| Recent check, no plan yet                 | Set by the check's urgency                                                                               | None            |
| Today's daily check, an answer not normal | Energy from the answer; neutral, or worried for very low energy or not eating (never unwell)             | None            |
| Nothing going on                          | Happy and healthy                                                                                        | None            |

A "recent check" is the pet's newest finished symptom check from the last 72 hours (`recentCheck` in [`check.ts`](../src/lib/types/check.ts)): the "within 24–48 hours" window, plus a day. Home and the check screen pass it in; after that the avatar is back to healthy unless a recovery plan says otherwise. Home also passes today's daily check (`today`), shared with its card through `TodayCheckProvider`, so the pet answers the moment both taps are in; a plan or a recent check outweighs it.

By urgency: `go_now` → unwell, `see_vet_soon` → worried, `monitor` → neutral. Missed check-ins and doses never change the avatar: they get a gentle nudge elsewhere, never a sad pet.
