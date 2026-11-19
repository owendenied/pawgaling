# Design system

How Pawgaling looks, reads and moves: principles, tokens, type, shape and depth, the four moods, motion, components, the shells, states, accessibility and the guardrails. Everything here is built: the tokens and utilities live in [`src/app/globals.css`](../src/app/globals.css), the components in [`src/components/ui/`](../src/components/ui/), [`src/components/design/`](../src/components/design/) and [`src/components/shell/`](../src/components/shell/). The living spec at `/design` renders every token and component in every state, the four moods and the motion catalogue from the real components, so it can't drift from the app. Checked November 2026.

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

### White chrome and neutrals

Every page and card is white. Saturated colour appears only where it means something; the warm wall survives inside room scenes and the Journal's scrapbook.

| Token       | Hex       | Use                                                                                |
| ----------- | --------- | ---------------------------------------------------------------------------------- |
| `snow`      | `#FFFFFF` | Every page and card                                                                |
| `cloud`     | `#F7F5FB` | Quiet fills: input backgrounds, skeletons, the watch-for block, hovered rows       |
| `line`      | `#E5E1EE` | 2px borders on cards, options, chips; dividers; the progress track                 |
| `line-edge` | `#D2CCE0` | The solid edge under neutral pressable things                                      |
| `input`     | `#8A879A` | Outlines that must be seen to use a control: form fields, checkbox and radio boxes |
| `ink`       | `#2B2840` | Headings, labels, icons                                                            |
| `ink-soft`  | `#4A4560` | Long body copy (`type-body` sets it)                                               |
| `muted`     | `#615C76` | Secondary text and captions                                                        |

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

`<UrgencyBadge urgency=…>` ([`urgency-badge.tsx`](../src/components/design/urgency-badge.tsx)) is the one way to show an urgency level: icon, the exact label from `URGENCY_LABELS` and colour together, never colour alone.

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

Solid and toy-like. Every blurred shadow is switched off (`--shadow-*: initial`); the only named shadow left is `shadow-polaroid`, a 3px solid lip for the scrapbook.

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

| Mood        | Screens                                                                          | Ground | Motion                             | Sound | Avatar      |
| ----------- | -------------------------------------------------------------------------------- | ------ | ---------------------------------- | ----- | ----------- |
| `petWorld`  | Home, Recovery, the Journal, the reveal, Galing!, the landing page               | `snow` | Springs as designed; the pet idles | Yes   | Shown       |
| `flow`      | Onboarding, the check's and check-in's questions, record and plan forms, sign-in | `snow` | Springs as designed; nothing idles | Yes   | Shown       |
| `results`   | A check's result, a follow-up's result, the vet summary, Records, Settings       | `snow` | Every spring becomes `gentle`      | No    | Shown       |
| `emergency` | Emergency mode only                                                              | White  | None: Motion skips every animation | No    | Steps aside |

- **Results:** calm copy, no bounce and no confetti. Urgency is always `<UrgencyBadge>`, and disclaimers stay visible with their text untouched.
- **Emergency:** still. No scene, no pet, no motion and no sound, with one clear action ("Go to a vet now", the `emergency` button) plus the vet summary. `MOOD_RULES.emergency` is `{ motion: "none", sound: false, avatar: false, surface: "bg-white" }`. `<ScreenMood mood="emergency">` wraps its children in `MotionConfig skipAnimations`, and a rule in `globals.css` (`[data-mood="emergency"]`) stops every CSS transition and animation on the whole page while an emergency screen shows, the navigation included. An emergency screen never renders inside a `FlowShell`. The design preview's emergency sample sits inside `[data-preview]`, so it stills only itself.
- **Sound:** a mood only allows sound; the owner's sound setting still has to be on.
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
| `drop`   | 16px above, rotated −4°                            | Speech bubbles                              |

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
| `animate-pulse-once` | The araw when a streak grows; the timeline's next stop on load     | None                      |

### The catalogue

Every moving thing in the app, so nothing gets invented in a component. `/design` plays each one with a replay button.

| Moment                | What moves                                                               | Moods             |
| --------------------- | ------------------------------------------------------------------------ | ----------------- |
| Press                 | The face sinks into its edge                                             | All but emergency |
| Option picked         | The tick pops in                                                         | flow, petWorld    |
| Progress bar          | The fill slides with `translateX` inside a clipped track, never `width`  | flow              |
| Next step             | The old question leaves one side as the new one arrives from the other   | flow              |
| Footer confirmation   | A calamansi-tint bar rises with a tick and two words                     | flow, petWorld    |
| Dose marked           | Today's circle fills with a tick that pops in, the araw pulses once      | petWorld          |
| Timeline on load      | The solid part slides from the start to today; the next stop pulses once | petWorld          |
| Check-in just done    | Its stop pops in, for ten minutes after it was finished                  | petWorld          |
| Avatar reveal         | The polaroid pops, the avatar scales in, confetti, `celebrate()`         | petWorld          |
| Galing!               | Confetti, the headline, three stat tiles counting up 150ms apart         | petWorld          |
| Loading               | Three paw beans bounce in turn; a tip cross-fades every four seconds     | flow              |
| Skeleton              | A light band slides across cloud blocks                                  | All but emergency |
| Popover, menu, dialog | Scales from 97% at the trigger; 200ms in, 150ms out                      | All but emergency |
| Switch                | The knob slides                                                          | All but emergency |
| Changing nav sections | Nothing                                                                  | n/a               |

### Reduced motion

`<MotionPreferences>` wraps the app shell. It always follows the device setting, and the in-app setting (`updatePreferences({ reduceMotion: true })`) turns motion down even when the device doesn't. Motion reads it from `MotionConfig`; CSS uses the `reduce-motion:` variant, which covers both (it matches `prefers-reduced-motion` and `[data-reduce-motion]` on `<html>`). Never use Tailwind's `motion-reduce:`, which only knows the device's.

With reduced motion: fades only. No loops, no confetti, no step slides; the progress bar jumps, the switch knob jumps, stat tiles show their final number, and the press is instant. No animation carries information that isn't also in text.

## Components

### Buttons

[`button.tsx`](../src/components/ui/button.tsx): Fredoka 600, a 2px border, and the `edge` utility on every pressable variant.

| Variant       | Face        | Label       | Edge             | Use                                                              |
| ------------- | ----------- | ----------- | ---------------- | ---------------------------------------------------------------- |
| `default`     | `ube`       | White       | `ube-edge`       | The one main action on a screen                                  |
| `secondary`   | `snow`      | `ube-ink`   | `line-edge`      | Every other action. 2px `line` border                            |
| `success`     | `calamansi` | `ink`       | `calamansi-edge` | Confirming something is done: "Mark as given", "Yes, all better" |
| `ghost`       | None        | `ink`       | None             | Icon buttons and toolbars. The one flat button                   |
| `destructive` | `snow`      | `ink`       | `ink`            | Deletes, always followed by a confirmation. 2px `ink` border     |
| `emergency`   | `gumamela`  | White, 24px | `gumamela-edge`  | "Go to a vet now" only                                           |
| `link`        | None        | `ube`       | None             | Inline links that act like buttons                               |

`outline` is kept as a name for older call sites and looks exactly like `secondary`. `success` is not a second primary: it appears inside a dialog or on a row, never beside a `default` button of the same size.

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

- **Option card** ([`option-card.tsx`](../src/components/ui/option-card.tsx), `OptionCard`, `OptionList`, `Tick`): a full-width answer on a native checkbox or radio. At least 56px tall, 16px radius, 2px `line` border on a 4px `line-edge`. Picked: `ube` border and edge, `ube-tint` fill, `ube-ink` text and a filled box with a white tick, so the state never rests on colour. The box is outlined in `input` (3.5:1). Disabled: `cloud` face, `muted` text, no edge. The invisible native input covers the whole card, so a tap anywhere lands on it and Space, arrow keys and form semantics work as usual. Use it for every question in a flow, red-flag questions included (they stay neutral when ticked; ticking one goes straight to the emergency screen).
- **Chip** ([`chip.ts`](../src/components/ui/chip.ts): `CHIP`, `CHIP_IDLE`, `CHIP_PICKED`, `CHIP_INTERACTIVE`): 40px, round, 2px border on a 2px edge. Picked like an option card. For filters, the pet switcher and toggles; compose with `peer-checked:`, `aria-pressed:` or `aria-current`.
- **Choice pills** ([`choice-pills.tsx`](../src/components/ui/choice-pills.tsx)): chips on native radios, for picking one of a few short options inside a form.
- **Switch** ([`switch.tsx`](../src/components/ui/switch.tsx), `SwitchTrack`): drawn after a native `<input type="checkbox" role="switch" className="peer sr-only">` in the same label. A 52 × 32 track; off is `cloud` with an `input` border and a `muted` knob, on is `ube` with a white knob carrying a tick. The knob slides on a quick, slightly springy curve.
- **Segmented control** ([`segmented.tsx`](../src/components/ui/segmented.tsx)): two to four views in one bordered `cloud` pill; the picked one is a raised white tile on a 2px edge with `ube-ink` text. Each option is a link that sets a search parameter, so it works without JavaScript and survives a reload. Views swap without sliding.

### Fields

[`field.ts`](../src/components/ui/field.ts): `FIELD`, `TEXTAREA`, `FIELD_LABEL`, `FIELD_HINT`. A field is 52px, 16px radius, `cloud` fill and a 2px `input` border. Focus turns the border `ube`, the fill `snow`, and draws the ring. The label sits above in Nunito 800, a hint below in `muted`. **Errors** keep an `ink` border (`aria-invalid`) with an alert icon beside a message that says what to fix: never red, never colour alone.

### Progress

[`progress.tsx`](../src/components/ui/progress.tsx): `role="progressbar"` with a label and a text value ("Step 2 of 5"). `lg` is 16px, the flow shell's bar, with a lighter stripe along the top of its fill; `sm` is 10px, for rows. Tones `ube`, `calamansi`, `mango`. The fill slides with `translateX` inside a clipped `line` track.

### Surfaces

- **Card** ([`card.tsx`](../src/components/ui/card.tsx)): `snow`, 2px `line` border, 20px radius, flat. Titles are `type-section`. Use it for static content: a status, a recap, a rail panel.
- **Pressable card:** a card that is a link or a button adds `PRESSABLE_CARD`: a 4px `line-edge`, the press and the focus ring. "Scan a card" and "Type it in" are pressable cards; a card that only shows things is never pressable.
- **Row** ([`row.tsx`](../src/components/ui/row.tsx), `Row`, `RowGroup`, `IconTile`, `Chevron`): 64px, a 40px icon tile in a job tint (`Tone`: ube, mango, papaya, calamansi, sky, cloud), a label, a caption and an optional trailing control. With `href` the whole row is a link with a chevron. Rows that belong together share one bordered card (`RowGroup`) with hairlines. Use rows for settings, reminders, medicines and history.
- **Stat tile** ([`stat-tile.tsx`](../src/components/ui/stat-tile.tsx)): a coloured 2px frame with a band on top carrying an eyebrow, and a white body with an icon and a number that counts up once on screen (in `petWorld`, without reduced motion). Screen readers hear only the final number. For Galing! and other summaries of effort, three at most.
- **Speech bubble** ([`speech-bubble.tsx`](../src/components/design/speech-bubble.tsx)): `snow`, 2px `line`, 16px radius, a tail toward the pet (`left`, `bottom`, `right`), Nunito 700 17. It drops in. The pet only ever says greetings, prompts and product tips here.
- **Pet photo** ([`pet-photo.tsx`](../src/components/pets/pet-photo.tsx)): a round photo of the pet with a 2px `line` ring, at 28, 36, 44 or 64px, wherever a pet is named: the sidebar, Home's pet chip and its menu, the pet chips. Photos live in the private bucket, so the server signs a link for each (`getPetPhotoUrls`, one hour) and nothing keeps it in the browser. It is decorative (`alt=""`); the name beside it carries the meaning. Without a photo, or when it fails to load, it shows the pet's own avatar, head and shoulders, when the screen passes the pet's traits (the sidebar, Home's pet menu and the pet chips do): a still picture of the 3D pet where the browser can draw one, otherwise the drawn pet, happy and well (a name tag, not a health report). Elsewhere it shows a faceless silhouette of the species in the pet's coat on `cloud`: a round head with soft hanging ears for a dog, two pointed ears for a cat, no eyes, nose or mouth. A light coat gets a 2px `line-edge` outline so white and cream still show on `cloud`; the ears take a second tone, darker than the coat or lighter on a very dark one. The sample pets have no photos, so the demo shows their avatars.
- **Colour picker** ([`color-picker.tsx`](../src/components/avatar/color-picker.tsx)): the avatar editor's colours, never the browser's colour dialog. A chunky swatch button (the colour, its name or "Custom", a chevron) opens a panel in place, not a pop-up: natural swatches (coat or eye colours, each named for screen readers, the picked one with an ube ring and a check) and two sliders, Shade and Colour, with a white thumb ringed in ube on a track that shows the colours it runs through.
- **Room nameplate:** on Home, the greeting and the room's title sit on a `snow` nameplate (85%) on the wall, so they read on the room at every time of day.
- **Polaroid and slip:** the scrapbook's white frame with a slight tilt on `shadow-polaroid`. An entry with a clip or a photo carries a small pinned picture; the rest are slips of words (the date, a Fredoka title, a line). Home shows the three newest as slips under the room. The Journal is the one place with handmade touches.

### Rewards

- **Streak badge** ([`streak-badge.tsx`](../src/components/design/streak-badge.tsx)): the araw and "3 araw" ("3-day streak" with Filipino touches off) in a `mango-tint` pill with a `mango` border; screen readers hear what the streak counts ("3 days of doses given"). The sun pulses once when the number grows. Never shown at zero, and a broken streak is never mentioned.
- **Araw and trophy** ([`reward-art.tsx`](../src/components/design/reward-art.tsx)): flat inline SVG from the tokens. The araw ("sun" and "day") stands for a streak; the trophy belongs to the Galing! celebration. Decorative: the text beside them carries the meaning.
- **Confetti** ([`confetti.tsx`](../src/components/design/confetti.tsx)): forty flat pieces in the five job colours, falling for about 1.2s with the Web Animations API (`transform` and `opacity` only), `aria-hidden`, drawn once and removed. Bump `fire` to play it again. It only plays in `petWorld` without reduced motion; the headline carries the moment otherwise.
- **Confirm banner** ([`confirm-banner.tsx`](../src/components/ui/confirm-banner.tsx)): the footer confirmation, a `calamansi-tint` bar rising from the bottom with a tick and two words ("Saved!", "Given!"), announced politely. It only says something went through; it never judges.

### Recovery

A recovery is time passing: check-ins on fixed days, doses every day and a hoped-for end. The screen shows that as a calendar of healing, not a path of lessons.

- **Next up** ([`next-up-card.tsx`](../src/components/recovery/next-up-card.tsx)): the screen's one primary button on an `ube-tint` card with no border. It names the open check-in and when it's due, with **Check in** (early is fine; a late one "was due", never "missed"). When every check-in is answered it offers **All better** (`success`), which opens "Mark the recovery as done?".
- **Healing timeline** ([`healing-timeline.tsx`](../src/components/recovery/healing-timeline.tsx), [`timeline-model.ts`](../src/components/recovery/timeline-model.ts)): one 8px track across the whole column, from the day the plan started to its last check-in, with the **All better** flag after it. Its scale is days, so check-ins on days 2, 5 and 11 sit at true distances; only neighbours too close for their labels are nudged apart.
  - The part behind today is solid `calamansi`; the part ahead is a dotted `line-edge`.
  - **Stops** are 28px. Done: `calamansi` with the trend's arrow (better up, about the same right, worse down, never red) or a tick. Next: `ube` with an `ube-tint` ring, the one stop that pulses once. Upcoming: white with a `line-edge` ring. Skipped: a dashed ring, labelled "Skipped". The day sits under each in Fredoka with tabular numbers, then a caption.
  - **Today** is a pin carrying the pet's photo or silhouette: the pet stands at today.
  - **Long plans.** A phone draws at most three check-ins full size and a wide track seven; past that only the start, the newest answer, the next check-in and the last are full size and the rest are small dots (6px on a phone, 10px where there's room), so the track never scrolls sideways. The track's own width picks the layout (a container query at 36rem).
  - A full-size stop with somewhere to go is a link (done to its result, next to the check-in) that presses to 96%; dots aren't links, since every check-in is in the Journal too. The flag is a 44px pressable chip on a 2px `mango-edge`.
  - **One moment a load.** The solid part fills once and the next stop pulses once. Coming back from a check-in's result, that check-in's stop pops in instead, and nothing pulses.
- **This week** ([`dose-week.tsx`](../src/components/recovery/dose-week.tsx), [`dose-week-model.ts`](../src/components/recovery/dose-week-model.ts)): a table with a row per dose time and a column per day, Monday to Sunday, today's letter on an `ube-tint` disc. Given: a `calamansi` dot with a tick. Today's: an `ube` ring on a 2px edge, the one cell that can be tapped; tapping marks it as given and tapping again undoes it. An earlier one nobody marked: a dashed `input` ring ("Not marked", never "missed"). Still to come: a faint dot. A key under the table names the three shapes. Each button's name carries the medicine, the day and the time, since two medicines can share a time. "Given!" rises once, whichever place marked the dose, and the streak's araw pulses.
- **The rail** (from 1024px): the watch-for list on a `cloud` block, always in full; **Medicines from your vet**, exactly as entered, with today's doses as rows; **For the vet**; and a quiet "Stop the plan". On phones the order is Next up, the timeline, the watch-for list, this week, medicines, the vet summary. A dose can be marked on today's circle in the grid or by its labelled **Mark as given** button under the medicine.

### Loading and empty

- **Paw loader** ([`paw-loader.tsx`](../src/components/design/paw-loader.tsx)): three toe beans bouncing in turn, with a `role="status"` label for screen readers (`showLabel` shows it too; `tone="white"` for an ube button). Never a bare spinner.
- **Loading tips** ([`loading-tips.tsx`](../src/components/design/loading-tips.tsx)): one product tip at a time, cross-fading every four seconds. Tips are about using the app, never about care.
- **Skeleton** ([`skeleton.tsx`](../src/components/ui/skeleton.tsx)): chunky `cloud` blocks in the shape of the screen to come, with a sliding highlight. Hidden from screen readers.
- **Route loading** ([`route-loading.tsx`](../src/components/design/route-loading.tsx)): the paw loader over skeletons, in one of four shapes (`room`, `timeline`, `flow`, `list`).
- **Empty state** ([`empty-state.tsx`](../src/components/design/empty-state.tsx)): the pet at about 120px through `<PetAvatar>`'s own props, one short line and one button, in a dashed card. The line is a prompt, never health information.

## Shells and navigation

There are two shells. The **app shell** frames every signed-in screen; the **flow shell** takes over the whole screen for a guided task.

### The app shell

[`app-shell.tsx`](../src/components/shell/app-shell.tsx) puts three layouts together, each shown only at its own size, so phone and desktop are separate designs, never one stretched. A skip link comes first.

| Size             | Navigation                                                                      | File                                                         |
| ---------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Phone, under 768 | A white bottom bar with a 2px top border: five places with labels, Check raised | [`bottom-nav.tsx`](../src/components/shell/bottom-nav.tsx)   |
| Tablet, 768–1023 | A top bar: the wordmark and the places in a row                                 | [`top-bar.tsx`](../src/components/shell/top-bar.tsx)         |
| Desktop, 1024 up | A 256px white sidebar with a 2px right border: wordmark, places, your pets      | [`app-sidebar.tsx`](../src/components/shell/app-sidebar.tsx) |

- **The places** live in [`nav-items.ts`](../src/components/shell/nav-items.ts): Home, Check, Journal, Records and Settings on desktop and tablet; Home, Journal, the raised Check, Records and Settings on phones. Each has the same name everywhere, and each landmark is named "Main" (only one shows at a time). Recovery counts as Home and the vet summary as Records (`also`), so a place is always lit.
- **Labels only.** There are no place captions; the room story lives in the screens themselves. On the sidebar the labels are 15px Nunito 800 in sentence case: nothing in the navigation is uppercase.
- **The current place** has an `ube-tint` fill, a 2px `ube` border, `ube-ink` text and the filled weight of its icon, and is never filled solid. On phones the current tab's filled icon sits in a tinted, bordered rounded square and its label turns `ube-ink`, so it doesn't rely on colour.
- **The raised Check** on phones is a 58px ube disc on a 5px `ube-edge`: the product's "something is wrong" button, the most tactile thing on the phone.
- **Switching places never animates;** a tap only presses (the link sinks to 98% for 90ms), and the icon swaps weight at once.
- **On an emergency screen the navigation steps back** (the `emergency:` variant): the raised Check lies flat like the other tabs and the current place turns `cloud` with a `line` border. It stays on screen as the way out, while "Go to a vet now" is the one clear action.
- **Your pets** ([`sidebar-pets.tsx`](../src/components/shell/sidebar-pets.tsx)) on desktop lists the pets with their photo, breed and age, then "Add a pet". The pet on screen is picked quietly, with a `line` border on `cloud` and an ube tick, so the current place stays the sidebar's one ube marker. The pet chips tick the picked pet too. Switching keeps the section, through the `pet` search parameter, as the pet chips ([`pet-switcher.tsx`](../src/components/shell/pet-switcher.tsx)) do on smaller screens.
- **The demo banner** ([`demo-banner.tsx`](../src/components/shell/demo-banner.tsx)) is a slim `mango-tint` strip: "Sample pets: nothing is saved." with "Create an account".

### The page

[`page.tsx`](../src/components/shell/page.tsx): `<Page mood title description? action? heading? wide?>`. A `type-title` heading with the screen's one main action on the same line, an optional description only when it says something the title doesn't, and a 672px column. `wide` is 1024px, for screens with a rail; `wide="full"` fills the space beside the sidebar up to 1200px, so the main column and its rail leave no empty margins at 1440. `heading` replaces the title row on a screen whose title shares its line with badges (Recovery); it renders the `<h1>` itself. The bottom padding clears the phone's bottom bar.

### The flow shell

[`flow-shell.tsx`](../src/components/shell/flow-shell.tsx): `FlowShell`, `FlowQuestion`, `FlowFooter`. The guided screen, after a Duolingo lesson:

- **Top:** a close button and the thick progress bar, with an optional `aside` (the pet's name). The close button leaves the flow; with `confirmClose` it asks first, with the `destructive` dialog, once something has been entered.
- **Middle:** one `FlowQuestion` in a centred 600px column: its `type-question` heading, an optional line and its answers. A new `stepKey` slides the question in from the side the owner is heading and moves focus to its heading.
- **Bottom:** a sticky `FlowFooter` with a 2px top border holding Back and the one main button, full width on phones and to the right on desktop.
- **Direction** (+1 forward, −1 back) is computed while rendering, by comparing the progress value with the previous one held in state, not in an effect, so the new question already knows which side to enter from on its first frame.
- **The navigation hides.** `FlowShell` renders `data-flow-shell`, and the sidebar, top bar and bottom bar carry `in-flow:hidden`. The `in-flow:` variant matches while `:root` has a `[data-flow-shell]` outside `[data-preview]`, so no route needs to opt in. An emergency screen never renders inside a flow shell, so the navigation comes back there.
- **Mood:** `flow` for questions, `petWorld` for the reveal and celebrations.

Flows: onboarding, `/check`, `/recovery/check-in`, `/recovery/new`, `/recovery/medicines/new`, `/records/new`, `/records/scan` and `/records/[id]/edit`.

## Icons and illustration

- **Utility icons:** Lucide and the app's own line icons in [`place-icons.tsx`](../src/components/icons/place-icons.tsx): 24px, a 2px stroke, round caps and joins, in the current text colour, decorative (whatever holds them carries the name).
- **Place icons:** the five places are one family on the same grid, drawn in the current text colour: a house with a paw-print door (Home; three toe beans, since four merge at 24px), a stethoscope (Check), a book with a ribbon (Journal), a folder with a tab (Records) and a gear (Settings). Each has two weights. The line weight is for places you aren't in, in `muted`. The `filled` weight is the same silhouette solid with its details knocked out, for the current place, in `ube-ink` (`ink` on an emergency screen). Colour comes from state, never from the icon, so the navigation shows one hue at a time. The raised Check keeps the white line stethoscope on ube.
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
| Not found     | The wordmark, "This page isn't here" and **Go home**                                                                                                                                                                                                     |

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
| A streak, on its badge   | 3 araw                          | 3-day streak                        |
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
2. **A card only for a unit you can act on.** Related rows sit under a plain heading with hairline dividers; whitespace and type size carry the hierarchy, not more borders. Neighbouring blocks shouldn't look alike without a reason. Home's panel is one status card, then today and what's coming up as one plain list; Recovery is a tinted card, a track, a table and a quiet block.
3. **One row of badges in a header,** on the title's line where there's room. On a phone a long urgency label takes its own row, and nothing else stacks under it.
4. **Colour for meaning, never decoration.** Icons in the navigation are one colour at a time. An icon tile's tint says what the row is: sky for reminders and records, papaya for a medicine, calamansi for done, mango for a reward. Settings' tiles are `cloud`, since a switch has no job colour.
5. **No dead space on desktop.** At 1440 a screen with a rail fills the space beside the sidebar (`wide="full"`, Recovery), or its column and rail sit centred at 1024px (`wide`: Records, Settings, a check's result). No narrow column floating in white.
6. **Say the specific thing.** Use the pet's name and the real date: "No reminders for Bantay yet. Add a record to get one.", not "Nothing due soon." Labels are short and verb-first.
7. **Motion answers an action, marks progress or celebrates a real moment.** Nothing plays just because a screen opened: Home's sheet doesn't rise, a finished quest's tick doesn't pop on every visit, and a dose's tick pops only when it has just been marked.
8. **Type has rhythm.** Use the whole `type-*` scale. Numbers that matter (dates, days, doses, times) are Fredoka or carry `tabular-nums`. Captions are `muted`, body copy `ink-soft`, labels `ink`.

And one about pictures: **no stand-in art where a photo would be.** A journal entry shows a little picture only when it has a clip or a photo; the rest are slips of words. A pet without a photo gets a silhouette that says "a dog" or "a cat", not a fake portrait.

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

`<PetAvatar />` in [`src/components/avatar/`](../src/components/avatar/). Two renderers draw it from the same props:

- **The 3D pet** draws a page's main pet (`stage`), from the Blender model (see "3D model contract" below). Stage pets: Home's room, the landing page hero, the sign-in pet, the onboarding reveal, the Galing! celebration, the check's "Where does it hurt?" step (the 3D exam), the two "examining" waiting screens and the avatar editor in Settings. One per page, because phones can't run many 3D canvases.
- **Portraits** draw the other avatars a screen doesn't tap or animate through a ref: a still picture of the 3D pet, so small pets match the main one (the records and recovery empty states, the landing page's lower Bantay, the empty state on `/design`). A screen can keep the animated SVG pet with `live`.
- **Quality:** the canvas draws at the screen's own pixel ratio up to 2×, but starts at 1× on a modest phone (4 GB of memory or less, or 4 cores or fewer; [`quality.ts`](../src/components/avatar/quality.ts)), and drei's `PerformanceMonitor` steps it down to 1× when frames slow and back up when there's room; after three real changes it stays low (`nextSharpness`). Only a real change counts: drei's own flip-flop count also counts "faster" reports from a device that's already at its sharpest, which dropped every smooth device to 1× within seconds. A still canvas (calm screens, reduced motion) has no monitor, since its on-demand frames would read as a slow device.
- **Simple pet:** a Settings switch (`simplePet`, saved in this browser) that draws the pet and its rooms flat everywhere: the SVG pet, the drawn rooms, no portraits and no background preload. For older phones, data saving or taste.
- **The SVG pet** (below, animated with Motion) draws the rest, and stands in for the 3D pet and portraits where they can't draw: if the model or WebGL fails, if the 3D pet or its picture isn't ready within 12 s of visible time (`SLOW_MS` in [`use-three-status.ts`](../src/components/avatar/use-three-status.ts); time in a hidden tab doesn't count, since a hidden tab draws no frames), and for a species without a model. It's the seated figure or the side view, chosen by the `figure` trait.

### The 3D pet

[`three-pet-avatar.tsx`](../src/components/avatar/three-pet-avatar.tsx) draws it with three.js (React Three Fiber), loaded only on pages with a stage pet. [`model-look.ts`](../src/components/avatar/model-look.ts) turns the props into the look: which meshes show, each shape key's weight, every colour and the clips.

- **When:** the browser has WebGL 2 without a slow-rendering warning ([`webgl.ts`](../src/components/avatar/webgl.ts)) and the species is in `MODEL_SPECIES`. While the 3D pet (or a portrait) loads, its box stays empty rather than showing the SVG pet only to swap it out; the 3D pet fades in over 200 ms on its first frame (no fade with reduced motion). If it fails or takes longer than 12 s, the SVG pet shows instead, for good, so the picture never changes twice.
- **Loading ahead:** once a page is idle, `Preload3d` ([`preload-3d.tsx`](../src/components/avatar/preload-3d.tsx)) downloads the 3D code and the models the next screens need, one per idle moment, into the same cache the 3D pet reads from, so the next screen's room draws straight away. In the app that's the owner's species only (a model is about 1 MB) and every room, the living room first; on the landing page it's only the living room, since the page already loads both sample pets. It skips browsers that can't draw 3D, the browser's data saver, and connections the browser reports as 3G or slower.
- **Look:** the flat toon of the review sheets ([`toon.ts`](../src/components/avatar/toon.ts)): three light bands from one key light at full strength, so the lit band shows each colour at its exact hex (no tone mapping); an inverted-hull ink outline 7 mm wide; a soft round shadow under the pet. The pet faces the viewer, turned about 7° so its legs don't line up behind each other.
- **Colours** follow the SVG pet's rules: the same coat palette (health fades the coat toward white), the pattern's second colour and accent, markings (eyebrows mango, blaze `muzzle`, socks white, unless a third colour is set), ink eyes unless the owner picked eye colours, the collar and bandana in the accessory colour, the charm mango, the cone `sky-tint`.
- **Motion:** the pose (standing, or sitting for a seated figure) holds the body; the mood loop plays on top of it (happy, neutral, worried, unwell, low energy, examined), slower as energy drops (down to 55% speed), and changes cross-fade over 0.35 s. Mood faces are shape keys that ease in and out. Celebrate, eat and wave play once through the ref and fade out at the end; one asked for while the 3D pet loads waits for it.
- **Moments at home** ([`pet-moments.ts`](../src/components/avatar/pet-moments.ts)): marking a dose as given queues `eat`, and a check-in that went well (its trend isn't worse and its urgency didn't rise) queues `wave`. The next room that shows the pet (Home, Journal or Records, `moments` on `LiveRoom`) plays it once, in place of its greeting; never the clinic corner or Galing! They're kept for the browser tab (session storage), one per pet, and skipped with reduced motion. They're reactions only; the screens carry the words.
- **Life in the pet's world** ([`pet-life.ts`](../src/components/avatar/pet-life.ts)): the pet blinks every 2–6 s (sometimes twice), its head follows the pointer anywhere on the page and looks ahead again after 3 still seconds (less keenly when worried, unwell or being examined), every 6–13 s it does a small idle that fits its mood, never the same one twice running, and a click or tap on its head is a pat (the cursor shows it's tappable). A happy pet pants with its tongue out, tilts its head, flicks an ear, sniffs and glances around; a calm one tilts, sniffs, flicks, glances and sometimes yawns (eyes shut); a tired one only glances, flicks an ear or yawns. A worried or unwell pet doesn't idle, and only a happy dog pants (a cat never does: in a cat, panting can be a sign of trouble), so nothing it does could be read as a symptom. These are for fun only: nothing depends on them, so they need no keyboard equivalent.
- **The 3D exam:** on the check's "Where does it hurt?" step, a tap on the pet picks the region of the surface under the finger, read from the model's per-vertex region values (`regionOfFace` in [`pet-model.ts`](../src/components/avatar/pet-model.ts)); just off the pet, the nearest of the invisible tap areas counts. It calls the same handler as the region pills, which stay the keyboard and screen reader way to choose. The picked part lights up on the pet itself: its colour leans toward ube, with a soft ube rim and an ube outline all the way round it. Turn left and Turn right buttons turn the pet an eighth of a turn, and a sideways drag turns it too. Picking a region from the pills turns the pet the short way round to show it (`regionTurn`: the face from the front, each leg from its own side, the tail from behind), so its highlight is never hidden behind the body; a tap on the pet leaves the view where the owner put it. Zoom in and Zoom out buttons, a pinch and the mouse wheel zoom up to 3× ([`exam-view.ts`](../src/components/avatar/exam-view.ts)): the camera draws only the crop, so the pet stays sharp, and zoomed in an up-and-down drag moves the picture (zoomed out it scrolls the page). Head pats are off during the exam. It works on calm screens and with reduced motion: the pet just turns at once instead of easing round. The canvas draws a frame whenever it comes into view, so a step sliding in from off screen never stays blank.
- **Holding still:** with reduced motion and on calm (results) screens it draws one frame of the pose and stops; it also stops drawing off screen. Emergency screens unmount it with the rest of the avatar.
- **Portraits** ([`portrait-renderer.ts`](../src/components/avatar/portrait-renderer.ts)): one hidden renderer, loaded on first use, draws them one at a time with the same framing, light and toon as the live pet (shared in [`pet-model.ts`](../src/components/avatar/pet-model.ts)), in the pose with the mood's face, and lets its graphics context go after 8 idle seconds. Sizes round up to a few widths (96–512 device pixels) so screens share pictures. Each is named by everything that shows plus a fingerprint of the model file ([`portrait-key.ts`](../src/components/avatar/portrait-key.ts)), kept in memory for the page and in the browser's Cache Storage between visits (the newest 60); a new export of the model replaces them all.
- **Kept on the device:** the service worker ([`public/sw.js`](../public/sw.js), registered on every visit in production by [`service-worker.tsx`](../src/components/pwa/service-worker.tsx)) keeps the pet and room models (`/avatar/*.glb`, `/rooms/*.glb`, cache `pawgaling-models-v1`): served from the cache at once and refreshed in the background (stale while revalidate), so rooms draw at once on later visits and keep drawing if the connection drops. Only these public files are kept; pages and signed photo links always go to the network.
- **Model files** are served from `public/avatar/`, outside the proxy; the Meshopt decoder is bundled with three.js, so nothing loads from a CDN.

### The contract

Everything outside `src/components/avatar/` builds against these props only ([`types.ts`](../src/components/avatar/types.ts)), so the renderer can change without touching any screen.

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

### 3D model contract

The 3D pet is a GLB file per species, made in Blender: `public/avatar/dog.glb` and `public/avatar/cat.glb`. Every name and budget below is defined once in [`model-contract.ts`](../src/lib/avatar/model-contract.ts), and [`check-model.test.ts`](../src/lib/avatar/check-model.test.ts) holds every committed model to it, so a model that breaks the contract fails CI. A species without a model yet is skipped, and the SVG pet draws it.

**Scale and direction:** metres, Y up, the pet facing +Z with its paws on y = 0. The medium build stands 0.6–1.4 m tall.

| Part            | In the file                                                                                                              | Driven by                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| Body            | Skinned mesh `Body`, armature `Rig` (at most 64 bones, 4 weights per vertex)                                             |                                         |
| Shape           | Shape keys `build_small`, `build_large`, `figure_*`, `muzzle_*`, `coat_*`                                                | `build`, `figure`, `muzzle`, `coatType` |
| Face            | Shape keys `face_happy`, `face_worried`, `face_unwell`, `blink`                                                          | `mood`, blinking                        |
| Ears, tail      | One mesh per variant: `Ears_0`…`Ears_7`, `Tail_0`…`Tail_5`; one of each shows                                            | `ears`, `tail`                          |
| Coat            | Material `Coat`; per-vertex attributes `_PATTERNS0`–`2` and `_MARKINGS`                                                  | coat colours, `pattern`, `markings`     |
| Eyes            | Materials `Eye`, `Iris_L`, `Iris_R`                                                                                      | `eyeColorLeft`, `eyeColorRight`         |
| Open mouth      | Mesh `Tongue` (materials `Tongue` and `Ink`), under the skin until the `mouth` and `tongue` bones slide it out           | idles (panting, a yawn)                 |
| Regions         | Per-vertex attributes `_REGIONS0`–`2` on `Body` and every ear and tail variant                                           | the 3D exam                             |
| Accessories     | `Collar` (always), `Bandana`, `RecoveryCone`, `Charm_tag`, `Charm_heart`, `Charm_star`                                   | `customSkin`                            |
| Bandages        | `Bandage_<region>` for each of the 12 body regions, parented to the region's bone; each has the `bandage_heal` shape key | `bandage`, `healing`                    |
| Tap areas       | Invisible `Hit_<region>` for each of the 12 body regions, for taps just off the pet                                      | `onRegionTap`, `selectedRegion`         |
| Poses           | Clips `pose_stand`, `pose_sit`, `pose_lie`                                                                               | `figure` (`seated` sits), room          |
| Moods           | Clips `idle_happy`, `idle_neutral`, `idle_worried`, `idle_unwell`, `low_energy`, `examined`, `still`                     | `mood`, `energy`, `health`, `examined`  |
| One-off actions | Clips `celebrate`, `eat`, `wave`                                                                                         | the ref handle                          |
| Movement        | Clips `walk`, `trot`, `sit_down`, `stand_up`, `lie_down`, `sleep`, `stretch`, `play_bow`                                 | the room                                |
| Reactions       | Clips `pat_head`, `glance_left`, `glance_right`                                                                          | touch and idle variety                  |
| Idles           | Clips `pant`, `head_tilt`, `sniff`, `yawn`, `ear_flick`                                                                  | idle variety                            |

- **Shape keys come from the trait lists.** The first value of each trait is the base shape; every other value is a shape key named after it (`muzzle_bearded`). `seated` is a pose, not a shape. Ears and tails carry every shape key the body has, so they deform with it.
- **Coat patterns are per-vertex values**, not textures, so they need no UV layout and look the same on every ear and tail variant (edited in Blender's Vertex Paint). Each non-solid pattern is one channel, in trait order: channel n of `_PATTERNSk` is pattern 4k + n + 1. The value picks the colour: under 0.25 the coat, 0.25–0.75 the second colour, over 0.75 the accent; the shader thresholds the blended values, so edges stay crisp. `_MARKINGS` holds the four markings in order: eyebrows, muzzle mask, blaze, socks. Non-coat vertices (eyes, nose, mouth) hold 0.
- **Body regions are per-vertex values too:** one-hot, channel n of `_REGIONSk` is 1 on region 4k + n (in `BODY_REGIONS` order) and 0 elsewhere. The eyes count as `eyes`, the nose, mouth and snout as `mouth`, every ear vertex as `ears` and every tail vertex as `tail`. Review the map on sheet 9.
- **Layered clips:** poses and movement drive the whole body; moods, reactions, one-off actions and idles animate only the head, ears, tail, chest, mouth and tongue, so they play on top of any pose.
- **New trait values** show up as missing names in the check until the model has them, so the model can't fall behind the trait editor unnoticed.

**Budgets**, from the phone test (a pet in a room held 90 fps on an upper mid-range Android):

| Budget                                                        | Limit                      |
| ------------------------------------------------------------- | -------------------------- |
| Triangles on screen (body, largest variants, all accessories) | 13,000, before the outline |
| File size, compressed                                         | 1.5 MB                     |
| Texture side                                                  | 2,048 px                   |

### Building the 3D pets

The pets are made in Blender 5.3, from a script and then by hand. Blender is found from the `BLENDER` environment variable, its usual install folder, or the PATH; only whoever edits the art needs it, since the exported files are committed.

1. `pnpm avatar:build dog` (or `cat`) runs [`scripts/blender/build_base.py`](../scripts/blender/build_base.py) once, writing `art/blender/dog.blend` (or `cat.blend`): a base pet with every contract name, its rig and weights, shape keys, ear and tail styles, accessories, bandages, tap areas, pattern values and starter clips. It refuses to overwrite an existing file, because hand edits live there (`--force` rebuilds from scratch).
2. Refine the art by hand in `art/blender/dog.blend`. Keep the names: the contract test reports any that go missing.
3. `pnpm avatar:export dog` exports it ([`export.py`](../scripts/blender/export.py)), compresses it with Meshopt into `public/avatar/dog.glb`, and runs the contract test. Every object is exported, hidden or not, in its rest pose with every shape key at 0. Two steps keep a pet small without changing what's drawn: channels of the layered clips (moods, actions, reactions, idles) that never leave `pose_stand`'s first frame are dropped, since the app plays those clips additively against that frame and such a channel adds nothing ([`slim-clips.mjs`](../scripts/slim-clips.mjs)); and a pet quantizes over one volume, so its meshes share one skin instead of a copy each. About 1 MB per pet (from 1.19 MB, Nov 2026). Rooms keep per-mesh volumes. There's no sparse step: written after Meshopt, every sparse accessor that held data came out as zeros (the muzzle shape keys, the body's markings and most body regions, until Nov 2026). The contract test checks the values as well as the names: every body region is painted somewhere, every marking on the body (eyebrows aren't painted on the 3D pets yet), and every trait shape key reshapes the coat.
4. `pnpm avatar:sheet dog` renders review sheets into `art/renders/dog/` (not committed): a turnaround, moods, poses and movement, every ear and tail, every pattern, every body shape, the accessories and bandages, and the body regions in their own colours. They use the app's look: three flat light bands from the key light's angle, an inverted-hull ink outline, and colours at their hex values.

**Cute proportions**, for every species (the anatomy is one block of numbers at the top of the build script):

- A big, wide, bean-shaped head with full cheeks, about as wide as the body is long, and a small, round body on short, chubby legs with big paws.
- Large eyes set low on the head and close together; big irises and big pupils with little white showing, set a touch inward and down; an ink rim that thickens into an upper lid line; two shines on the same side of both eyes, toward the key light.
- A small, low snout; a tiny rounded-triangle nose with a shine, right between the eyes; a small "w" smile under a short line from the nose, drawn as a flat brush stroke on the skin (a tube got an outline of its own, which doubled the line).
- The pet faces the viewer. Happy eyes curve up into crescents; worried and unwell eyes droop toward the outer corners (the upper lid closes more there); a blink closes to a dark line.
- A soft blush on the cheeks, painted into the skin (the spare 12th pattern channel) and blended in softly by the app: about half strength on light coats, fading out on darker ones, where pink would read as a smudge (`blushFor` in [`model-look.ts`](../src/components/avatar/model-look.ts)).
- The muzzle mask (an owner's marking, or one read from the photo) is a soft patch over the snout and lower cheeks, in the pet's second colour lightened.
- **The cat** follows the same rules, cat-shaped: an even rounder, wider head with full cheeks and almost no snout; slightly bigger eyes; a small pink nose (the tongue's colour) over a little "ω" mouth; three short whisker strokes on each cheek, laid on the skin like the mouth; broad triangular ears set higher on the head, pink inside (the blush channel, so it fades on dark coats too); a slimmer body on lighter legs; longer, thinner tails. One build script makes both: the species picks the anatomy block, the ear and tail order and the cat's extras.

How the base is built, so hand edits can follow the same ideas:

- **Body:** overlapping round shapes fused by a voxel remesh, smoothed, then rebuilt as even quads (QuadriFlow), with the mirrored halves' middle vertices merged. Even quads matter: toon bands follow the surface's normals, and uneven triangles make their edges blotchy. An open middle seam splits when a shape key pushes along the normals.
- **Everything that sits on the skin is fitted to it and rides it.** The eyes, nose, mouth, collar, bandana, charms and bandages are placed by casting rays at the body. A riding vertex takes its bone weights and its shape-key movement from the nearest point of the skin, so it bends, grows and fluffs up with the skin under it and can't sink in or float off.
  - Eyes are stacks of shallow domes laid on the skin (white, rim, iris, pupil, shines) whose edges tuck just under it. The face keys reshape an eye in its own disc coordinates and lay it on the skin again, so a blink never cuts into the head.
  - The collar and the leg, belly, head and tail wraps are straps fitted around the body: rays go out from an axis at every angle, and the strap's inside follows the surface they meet. The bandana is cloth laid down the chest under the collar; patches are padded plasters laid on the skin.
  - Rays straight down the middle are nudged off it, or they can slip through the seam to the back of the head.
- **The open mouth** is the cartoon trick for a mouth on one fused surface: a dark oval and the tongue sit just under the skin below the smile, and the `mouth` and `tongue` bones slide them out (and scale the oval for a yawn). The app shows it only while a clip opens it (`showMouth`): a long muzzle leaves too little skin over it, and shut it would show through as a dark oval under the nose. On a muzzle key the nose, the smile and the open mouth each move as one piece, with the skin under their centres, so the muzzle can't smear them.
- **Shape keys:** body and fur keys are functions of position on the skin, ears, tails and tap areas; riding meshes follow the skin. The fur stays short around the eyes and nose. Movements under 0.3 mm are zeroed, so the export can store each key sparsely.
- **Rig:** 27 bones. The head and neck bend down with +X; the tail swings side to side with Z.
- **Ears** grow from a root on the skin (up and to the side of the head): flattened spheres along a path, fused into one soft shape like the tails, one ear at a time and then mirrored. Upright ears face forward (wide from side to side); floppy and hound ears drape over the side of the head to its widest point, then hang free beside the cheeks. Each ear's root then sinks into the skull, so there's no gap where it meets the head, and the rest is kept just clear of the skin. Ears ride the skin under them for every shape key, plus their own fur, and go fully to `ear.L` or `ear.R`, whose heads sit at the roots.
- **Tail styles** are weighted along their length across `tail1`–`tail4`.
- **Face masks** (the `mask` pattern, and the face of `pointed`) are an oval over the muzzle up to just above the eyes, as on a pug, a shepherd or a Siamese, never the crown, which reads as a hood.
- **Coat patterns** are values per vertex that follow the anatomy. A tabby's stripes run down the sides of the body, round the legs and tail, and up the forehead and over the crown (the tabby's M), with the face below the eyes plain: bands along the body would ring the head, which faces forward, like a hood.

### 3D rooms

Each place in the pet's home is a 3D room, a GLB file in `public/rooms/` made in Blender like the pets: the living room (`living-room.glb`, Home) the clinic corner (`clinic-corner.glb`, Check) the scrapbook nook (`scrapbook-nook.glb`, Journal), the entryway, the drawer by the door (`entryway.glb`, Records) and the backyard (`backyard.glb`, the Galing! celebration). Every name and budget is defined once in [`room-contract.ts`](../src/lib/rooms/room-contract.ts), and [`check-room.test.ts`](../src/lib/rooms/check-room.test.ts) holds every committed room to it.

**Scale and direction:** metres, Y up; the pet stands at the origin facing the camera (+Z).

| Part          | In the file                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| Shell         | `Floor`, `Walls` (back and side walls, baseboards, ceiling), `Window`                                  |
| Sky           | `Sky`: four bands, the sun (the moon at night), rooftops and a mango tree behind the window            |
| Furniture     | `Mat` (the banig the pet stands on), `Bed`, `Shelf`, `Frame`, `Fan_blades`                             |
| Journal photo | `Frame_photo`: a plane with texture coordinates, for the newest journal photo                          |
| Tappable      | `Tap_records` (the aparador's drawers), `Tap_journal` (the scrapbook), `Tap_check` (the first-aid box) |
| Keepsakes     | `Keepsake_medal` (on the wall), `Keepsake_star` and `Keepsake_cup` (on the shelf), hidden until earned |
| Spots         | Empties `Spot_stand`, `Spot_sit`, `Spot_lie` (the bed): where the pet goes, facing as it should        |
| Cameras       | `Cam_phone`, `Cam_desktop`: the framing for each layout                                                |

That's the living room. Each room has its own parts and spots (`ROOM_PARTS`, `ROOM_SPOTS`); every room has `Spot_stand` and both cameras. The clinic corner is `Walls` (two walls meeting in a corner, and the floor), `ExamMat` (the padded mat the pet stands on, where `Spot_stand` is), `Scale`, `Shelf` (the first-aid box and towels), `Pegboard` (a brush, a comb, a leash), `Clipboard`, `Stool` and `Plant`, with one framing for both layouts. Calm, cool walls; nothing red, nothing that plays doctor. The scrapbook nook is `Walls`, `Rug`, `Cushion` (the pet rests on it: `Spot_lie` sits a little into it, because the lying pose brings the belly about 2 cm above its spot), `Corkboard` (polaroids held with washi tape in every tint), `Lights` (string lights), `Desk` (an open scrapbook and a jar of markers) and `Bookshelf`, framed as a wide banner. The entryway is `Walls` (the wall, planks, and tiles by the door), `Door` (a small window, a mango knob, a doormat), `Hooks` (the leash and a tote, hanging by their loops), `Calendar` (the next due dates dotted on) and `Aparador` (four labelled drawers, the pet's papers), framed as a wide banner too. The backyard has no walls: `Sky` (the open sky, recoloured for the time of day like the window's, and the neighbours' houses), `Ground` (striped grass), `Fence` (pickets), `Tree` (a mango tree), `Bunting` (party flags in mango, papaya, ube, calamansi and sky), `DogHouse` (with a bone by its door) and `Garden` (flowers along the fence, a ball and stepping stones), framed as a wide banner. Small round parts sit in a smooth-shaded mesh: in a flat-shaded one, each face's outline is pushed out on its own and the outline breaks into dashes.

- **Colours are design tokens.** Every material is named after the token that colours it (`WallLight` is `--color-wall-light`, `Cross` is `--color-ube`); the checker rejects any other. Red never appears: the first-aid box's cross is ube, because gumamela is for emergencies.
- **Light is the pets' flat toon.** The time of day changes the key light's colour and the sky's tokens (morning, golden, night); nothing is baked. The sky behind the window is unlit, so its colours show as they are.
- **Budgets:** 10,000 triangles and 1 MB per room, so a room and a pet stay near the phone test's load. The living room is about 9,700 triangles and 144 KB; the clinic corner about 4,500 and 64 KB; the scrapbook nook about 9,000 and 119 KB; the entryway about 6,700 and 89 KB; the backyard about 6,900 and 92 KB.

**In the app:** a room is drawn by [`live-room.tsx`](../src/components/avatar/live-room.tsx) where the browser can draw the pet in 3D. Home's room is the living room, and the pet waves when it opens. The frame on Home's wall (`Frame_photo`) holds the pet's newest photo from a check or check-in (a 15-minute signed link, `getNewestPhotoUrl`), else the pet's own photo, else a still picture of the pet itself, happy and well; it's cropped to fill the frame on a warm card and tinted by the room's light, so it dims at night with the room. Nothing in the frame is kept in a cached portrait. Keepsakes, earned and never taken away ([`keepsakes.ts`](../src/lib/recovery/keepsakes.ts)), show in Home's room (`Keepsake_*`, hidden until earned): a medal on the wall for the first finished recovery, a star on the shelf for 3 days in a row with every dose given (the best run ever, so it never drops), and a cup for 2 finished recoveries. The owner's next pet rests on the bed in Home's room (`Spot_lie`, `guest` on `LiveRoom`), drawn simply to keep the phone's load down: the same model without outlines, in the lying pose, with no life of its own, and calm and well (who's home, not how they're doing). Tapping it opens its own Home; the pet switcher stays the accessible way. In Home's room the aparador opens Records, the scrapbook on it the Journal, and the first-aid box a Check (`Tap_*`, `taps` on `LiveRoom`): a mouse shows a pointer over them, and whatever stands in front hides what's behind. It's pointer only, a shortcut; the navigation stays the accessible way, as the room is decoration to screen readers. On Check, while the check runs, the pet is looked over in the clinic corner, in a rounded card above the steps (the "Where does it hurt?" exam stays room-free, so tapping, turning and zooming stay clear). On Journal, a wide banner under the title shows the pet lying on its cushion in the scrapbook nook: a room can ask for a resting pose (`pose_lie`, `pose_sit`), and the pet takes it on the room's spot for it. On Records, the same banner shows the pet sitting by the front door, ready for its next walk or visit (the page is calm, but the banner takes the pet's world mood, so the pet idles, blinks and looks around as in its other rooms). On Galing!, the mango band opens on the backyard: the pet celebrates once on the grass while confetti falls (a room's `greet` names what the pet does when it opens: Home's `wave`, Galing!'s `celebrate`). Without 3D, each room's place shows just the pet (`RoomPet`, only an empty space while the room draws it). For the living room: One canvas draws the room and the pet: the room's camera for the layout (`Cam_phone` under 768px, `Cam_desktop` from 768px), lit from the window's side, the pet standing on `Spot_stand`, and the fan turning (not with reduced motion or on calm screens). The time of day in Manila picks the palette ([`palettes.ts`](../src/lib/rooms/palettes.ts)): morning keeps the tokens under a white light; golden hour turns the sky golden under a warm light (`papaya-tint`); night turns the sky, rooftops and tree to their night tokens under a dim blue-violet light. The unlit ceiling takes the light's colour itself, so it dims with the room. While the 3D room loads, a still band in the room's own colours under the time of day's light holds its place (`roomBackdrop` in [`palettes.ts`](../src/lib/rooms/palettes.ts): wall over floor, or sky over grass), and the room and pet fade in together on their first frame, so the pet never shows before its room. The drawn 2D room shows only where the 3D room can't draw (no WebGL 2, no model for the species, a failed load, or no first frame within 12 s), and then stays; its pet is only an empty space while the 3D room draws it, so the page never runs two pets. The room carries the pet's label for screen readers; the furniture is decoration.

**Building a room:** `pnpm avatar:build living-room` (or `clinic-corner`, `scrapbook-nook`, `entryway`, `backyard`) runs [`build_room.py`](../scripts/blender/build_room.py) once (it refuses to overwrite hand edits), `pnpm avatar:export living-room` exports it with its cameras and texture coordinates, compresses it into `public/rooms/` and runs the room check, and `pnpm avatar:sheet living-room` renders the room with the dog in it at day, dusk and night, in both framings (options: `pose=lie` puts the dog on `Spot_lie` in the lying pose; `phone=` and `desktop=` set each framing's width ÷ height) ([`render_room.py`](../scripts/blender/render_room.py)), into `art/renders/living-room/`. Furniture is built from soft, bevelled boxes, cylinders and spheres; a potted plant's leaves each grow on a stem from the soil (`sprout`), so none float; a part's faces are tagged with its material by identity, because bevelling frees faces whose slots later parts reuse.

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
- **The shapes keep to the hit areas** in [`parts/regions.tsx`](../src/components/avatar/parts/regions.tsx), so a tap lands on the part it looks like. Move a shape and its hit area together, or not at all.

### Behavior

- **Idles** in the pet's world. The SVG avatar breathes (slower when energy is low), blinks, and wags when happy or neutral with enough energy. On results screens it keeps only breathing and blinking.
- **Reduced motion** (the device setting or the in-app one) stops all idling.
- **Holding still** uses the `reducedMotion` and `calm` fields. The `examined` field locks selection and holds the examination pose. On the region-picking step, `regionSelection` keeps the avatar still and accepts body-region taps. The check flow owns the selected region and mirrors it to the portrait. Choosing Back or Not sure clears the visible highlight.
- **Tap-to-point** is pointer only: neither the SVG hit areas nor the 3D tap areas can be focused. **Any screen that passes `onRegionTap` must also provide its own accessible list of regions**, wired to the same handler, like the symptom check's "Where does it hurt?" pills (which also show the selection and offer "Not sure").
- **Steps aside** on emergency screens: it renders nothing inside `<ScreenMood mood="emergency">`.
- **Never delivers medical results.** It only reacts; results are written in the app's neutral voice.

### From app data to props

[`use-pet-state.ts`](../src/components/avatar/use-pet-state.ts) is the only place that decides how the avatar looks (`derivePetState`, or the `usePetState` hook):

| Situation                 | Health, energy, mood                                                                                     | Bandage         |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| Active recovery plan      | Set by the plan's urgency; the latest check-in's trend moves health ±15; energy from the check-in answer | Affected region |
| Recent check, no plan yet | Set by the check's urgency                                                                               | None            |
| Nothing going on          | Happy and healthy                                                                                        | None            |

A "recent check" is the pet's newest finished symptom check from the last 72 hours (`recentCheck` in [`check.ts`](../src/lib/types/check.ts)): the "within 24–48 hours" window, plus a day. Home and the check screen pass it in; after that the avatar is back to healthy unless a recovery plan says otherwise.

By urgency: `go_now` → unwell, `see_vet_soon` → worried, `monitor` → neutral. Missed check-ins and doses never change the avatar: they get a gentle nudge elsewhere, never a sad pet.
