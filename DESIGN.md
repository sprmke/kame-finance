---
version: alpha
name: Kame Finance — Stripe-derived design system
description: >-
  Financial-infrastructure look for Kame Finance, derived from Stripe's live HDS tokens
  (stripe.com, Nov 2026). Deep navy ink on white, a single blurple action color, thin
  (300) display type with negative tracking, 4px buttons, 6px cards, hairline frames,
  navy-tinted layered shadows, and an orange → magenta → violet gradient ribbon used as
  atmosphere only.
colors:
  primary: "#533afd"
  primary-hover: "#4032c8"
  primary-press: "#2e2b8c"
  primary-soft: "#665efd"
  primary-quiet: "#e8e9ff"
  primary-subdued: "#e2e4ff"
  primary-border: "#b9b9f9"
  primary-wash: "#f5f5ff"
  ink: "#061b31"
  ink-secondary: "#273951"
  ink-soft: "#50617a"
  ink-mute: "#64748d"
  ink-quiet: "#7d8ba4"
  canvas: "#ffffff"
  canvas-subdued: "#f8fafd"
  hairline: "#e5edf5"
  hairline-strong: "#d4dee9"
  navy-canvas: "#101013"
  navy-surface: "#151519"
  navy-raised: "#1a1a1e"
  navy-hairline: "#2c2c30"
  brand-dark: "#1c1e54"
  orange: "#ff6118"
  ruby: "#ea2261"
  magenta: "#f44bcc"
  lemon: "#f9b900"
  success: "#006f3a"
  success-bright: "#00b261"
  error: "#d8351e"
typography:
  display-xxl:
    fontFamily: Inter
    fontSize: 56px
    fontWeight: 300
    lineHeight: 1.03
    letterSpacing: -0.025em
  display-xl:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: 300
    lineHeight: 1.15
    letterSpacing: -0.02em
  heading-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 300
    lineHeight: 1.1
    letterSpacing: -0.02em
  heading-md:
    fontFamily: Inter
    fontSize: 26px
    fontWeight: 300
    lineHeight: 1.12
    letterSpacing: -0.01em
  heading-sm:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: 300
    lineHeight: 1.1
    letterSpacing: -0.01em
  title:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 300
    lineHeight: 1.4
  body:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.3
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
  eyebrow:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.06em
  numeric:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: tnum
  code:
    fontFamily: Source Code Pro
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  xs: 2px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 16px
  pill: 9999px
spacing:
  px: 1px
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  section: 64px
  band: 96px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    padding: 11.5px 20px 12.5px
    height: 40px
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: 10.5px 20px 11.5px
    height: 40px
  button-quiet:
    backgroundColor: "{colors.primary-quiet}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    height: 32px
  card:
    backgroundColor: "{colors.canvas}"
    rounded: "{rounded.md}"
    padding: 24px
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 0 12px
    height: 36px
  badge:
    rounded: "{rounded.sm}"
    padding: 2px 6px
---

# Kame Finance design system

Kame Finance looks and behaves like Stripe: financial infrastructure that feels calm, exact and
expensive. This file is the source of truth for every screen. Tokens live in
`apps/web/src/app/globals.css` and `apps/web/tailwind.config.ts`; primitives live in
`apps/web/src/components/ui/`.

## Provenance

Values were measured from stripe.com on 2026-11-30, not guessed from screenshots:

| Source | What it gave us |
| --- | --- |
| Stripe CSS (`--hds-*` custom properties, 1,090 tokens) | Exact color primitives, semantic roles, light/dark pairs, radius, spacing, shadows, type scale |
| [dembrandt](https://github.com/dembrandt/dembrandt) (headless Chromium, computed styles) | Real button/border/shadow usage counts, motion durations and easings, gradients |
| [brandmd](https://github.com/yuvrajangadsingh/brandmd) | Cross-check of dominant palette, radii and button geometry |
| [getdesign.md/stripe](https://getdesign.md/stripe/design-md) (VoltAgent awesome-design-md) | Narrative rationale; its pill-button claim is outdated — live buttons are 4px |
| Playwright probe of the hero, nav, headings and sections | Container width, section backgrounds, two-tone headline colors |

Söhne (Stripe's typeface) is licensed, so we use **Inter** at the same weights and tracking.

## 1. Atmosphere

- White canvas, deep-navy ink (`#061b31`), never pure black text.
- One action color: blurple `#533afd`. One filled button per region.
- Headlines are **thin** (300) with negative tracking. Weight comes from size, not boldness.
- Two-tone headings: a navy lead sentence followed by a soft slate continuation
  (`ink` then `ink-mute`). Used for page intros and landing sections.
- Structure comes from **hairlines** (`#e5edf5`) and framed columns, not from heavy cards.
- Color atmosphere comes from the **gradient ribbon** (orange → ruby → magenta → violet → blue).
  It decorates heroes and accent edges only — never fills controls or text blocks.
- Money is set in tabular figures (`tnum`) everywhere.

## 2. Color

### Primitives (exact Stripe HDS values)

| Scale | 25 | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 990 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| brand | `#f5f5ff` | `#e8e9ff` | `#d6d9fc` | `#b9b9f9` | `#9a9afe` | `#7f7dfc` | `#665efd` | `#533afd` | `#4032c8` | `#2e2b8c` | `#1c1e54` | — |
| neutral | `#f8fafd` | `#e5edf5` | `#d4dee9` | `#bac8da` | `#95a4ba` | `#7d8ba4` | `#64748d` | `#50617a` | `#3c4f69` | `#273951` | `#1a2c44` | `#061b31` |
| navy → charcoal (dark UI) | `#f4f4f5` | `#eaeaec` | `#dadadd` | `#c5c5c9` | `#aaaab1` | `#888891` | `#67676f` | `#4e4e56` | `#3a3a40` | `#2c2c30` | `#222226` | `#101013` |

Accents: orange `#ff6118` / `#d04900`, ruby `#ea2261` / `#b51145`, magenta `#f44bcc` / `#cf2cab`,
lemon `#f9b900` / `#9b6829`, success `#00b261` / `#006f3a`, error `#f3432a` / `#d8351e`.
Each has a pale wash (`orange-50 #ffe5da`, `ruby-50 #fee8eb`, `magenta-50 #ffe6f5`,
`lemon-25 #fff2d8`, `success-100 #b6f2c7`, `error-100 #feb9ac`).

Tailwind exposes every scale: `bg-brand-600`, `text-neutral-500`, `border-navy-800`,
`bg-ruby-50`, etc.

### Semantic roles (shadcn variables)

| Role | Light | Dark (charcoal, not Stripe navy) |
| --- | --- | --- |
| `background` | `#ffffff` | `#101013` navy-990 |
| `foreground` | `#061b31` neutral-990 | `#fafafa` |
| `card` / `popover` | `#ffffff` | `#151519` navy-975 |
| `muted` (subdued surface) | `#f8fafd` neutral-25 | `#1a1a1e` navy-950 |
| `muted-foreground` | `#64748d` neutral-500 | `#aaaab1` navy-300 |
| `soft` text | `#50617a` neutral-600 | `#c5c5c9` navy-200 |
| `border` | `#e5edf5` neutral-50 | `#2c2c30` navy-800 |
| `input` | `#d4dee9` neutral-100 | `#3a3a40` navy-700 |
| `primary` | `#533afd` | `#665efd` brand-500 (hover `#7f7dfc`) |
| `accent` (hover/selected wash) | `#f5f5ff` brand-25 | `#2c2c30` navy-800 |
| `accent-foreground` | `#533afd` | `#9a9afe` brand-300 |
| `ring` | `#533afd` | `#7f7dfc` brand-400 |
| `success` | `#006f3a` | `#00b261` |
| `warning` | `#9b6829` | `#f9b900` |
| `destructive` | `#d8351e` | `#f4745c` |

Rules:
- Text on white uses `foreground`, `soft` or `muted-foreground` only. Brand color is for links,
  selected states and actions — never for body copy.
- Status uses a tinted wash plus a darker text of the same hue (see Badge).
- Never introduce new hues. Category charts pick from the accent families below.

### Gradient ribbon

Stripe's hero ribbon, recreated in CSS (`.stripe-ribbon`) from its live stops:

```
#ffcf5e (lemon) → #ff6118 (orange) → #f44bcc (magenta) → #7f7dfc (brand-400) → #533afd (brand-600) → #9a9afe
```

Card accents reuse Stripe's `--hds-card-accent-background` stops, e.g.
`linear-gradient(90deg, #ff9940, #f56585, #d563fb, #7b27ff)`.

## 3. Typography

Inter (variable, `opsz` enabled) for everything; Source Code Pro for code and IDs.

| Token | Size / line | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `display-xxl` | 56 / 1.03 | 300 | -0.025em | Landing hero (desktop) |
| `display-xl` | 48 / 1.15 | 300 | -0.02em | Landing section openers |
| `heading-lg` | 32 / 1.1 | 300 | -0.02em | Page titles, auth titles |
| `heading-md` | 26 / 1.12 | 300 | -0.01em | Bento titles, big stat values |
| `heading-sm` | 22 / 1.1 | 300 | -0.01em | Panel headings, stat values |
| `title` | 16 / 1.25 | 500 | -0.01em | Card titles, dialog titles |
| `body-lg` | 18 / 1.4 | 300 | 0 | Marketing lead paragraphs |
| `body` | 14 / 1.43 | 400 | 0 | Default app text |
| `label` | 13 / 1.3 | 500 | 0 | Form labels, table headers |
| `caption` | 12 / 1.35 | 400 | 0 | Meta text, helper text |
| `eyebrow` | 11 / 1.2 | 500 | 0.06em, uppercase | Group labels in nav and sections |

Tailwind: `text-display-xxl`, `text-display-xl`, `text-heading-lg`, `text-heading-md`,
`text-heading-sm`, `text-title`, `text-body-lg`, `text-label`, `text-caption`, `text-eyebrow`.
Numbers: `tabular-nums` (also `.num`). Never use `font-bold` for headings; display tiers are 300,
UI titles are 500, emphasis inside body is 500.

## 4. Space, layout, shape

- Base unit 8px with 2/4/6/12 sub-steps (Stripe `--hds-space-core-*`).
- Content max width **1264px** (Stripe `--hds-space-layout-content-maxWidth`), 16px gutters on
  mobile, 24–32px on desktop.
- Marketing sections: 96px vertical rhythm; framed column with 1px hairlines on both sides.
- App pages: 32px top padding, 24px between sections, 16px inside dense lists.
- Radius: `rounded-xs` 2px (chips in tables), `rounded-sm` 4px (**buttons, inputs, badges**),
  `rounded-md` 6px (**cards, popovers, menus**), `rounded-lg` 8px (dialogs, media),
  `rounded-xl` 16px (device/dashboard mockups). Pills only for avatars and dots.

## 5. Elevation

Stripe's shadows are navy-tinted and layered. Use the smallest that works.

| Token | Value |
| --- | --- |
| `shadow-xs` | `0 2px 10px rgba(0,55,112,.06), 0 1px 4px rgba(0,59,137,.04)` |
| `shadow-sm` | `0 5px 14px rgba(0,55,112,.08), 0 2px 8px rgba(0,59,137,.05)` |
| `shadow-md` | `0 6px 22px rgba(0,55,112,.10), 0 4px 8px rgba(0,59,137,.02)` |
| `shadow-lg` | `0 15px 40px -2px rgba(0,55,112,.10), 0 5px 20px -2px rgba(0,59,137,.04)` |
| `shadow-xl` | `0 20px 80px -16px rgba(0,55,112,.14), 0 10px 60px -16px rgba(0,59,137,.06)` |
| `shadow-float` | `0 30px 45px -30px rgba(50,50,93,.25), 0 18px 36px -18px rgba(0,0,0,.10)` |

Cards at rest: hairline border, no shadow (or `shadow-xs`). Popovers and menus: `shadow-lg`.
Dialogs: `shadow-xl`. Marketing mockups: `shadow-float`. Dark mode drops the blue tint
(neutral charcoal shadows).

## 6. Motion

- Default: `300ms cubic-bezier(0.25, 1, 0.5, 1)` (`ease-stripe`) for color, border, opacity.
- Buttons: `240ms cubic-bezier(0.45, 0.05, 0.55, 0.95)`.
- Overlays: `300ms cubic-bezier(0.165, 0.84, 0.44, 1)` (`ease-out-quart`).
- Hover arrows: the `›` chevron in CTAs nudges 2px right on hover.
- Respect `prefers-reduced-motion`.

## 7. Components

**Button** — 4px radius, weight 500, 14px label.
- `default`: brand fill, white text, hover brand-700.
- `secondary`: white fill, brand text, 1px brand-200 border, hover brand-25 fill.
- `outline`: white fill, ink text, hairline-strong border, hover subdued fill (neutral actions).
- `quiet`: brand-50 fill, brand text, hover brand-100 (inline tertiary actions).
- `ghost`: transparent, soft text, hover subdued fill.
- `link`: brand text, no padding, hover brand-800.
- `destructive`: error fill.
- Sizes: `sm` 32px, `default` 36px (app) , `lg` 40px, `xl` 48px (marketing hero).
- CTA pattern: label + `ChevronRight` (the Stripe `›`).

**Card** — white, 1px hairline, 6px radius, no shadow. Header 16px `title`; optional right-side
actions. Interactive cards lift to `shadow-sm` and brand-100 border on hover. Optional
`accent` prop adds a 2px gradient edge on top.

**Stat** — eyebrow label, thin value (`heading-sm`/`heading-md`, tabular), optional caption.
Stats sit in a single bordered strip divided by hairlines instead of separate boxes.

**Table** — no outer card chrome beyond hairline; 12px uppercase-free headers in `label`
style, `muted-foreground`; 44px rows divided by hairlines; numbers right-aligned with `tnum`;
row hover `muted`.

**Badge** — 4px radius, 12px/500, wash background + darker text:
`neutral` (neutral-50 / neutral-700), `brand` (brand-50 / brand-700), `success`
(success-100 / success-600), `warning` (lemon-25 / lemon-500), `danger` (ruby-50 / ruby-600),
`info` (navy-50 / navy-600), `orange` (orange-50 / orange-600), `magenta` (magenta-50 / magenta-600).

**Input / Select / Textarea** — 36px, 4px radius, neutral-100 border, white fill, placeholder
neutral-400, focus: brand-600 border + 3px `rgba(123,126,255,.35)` ring (Stripe
`focus-outerSoft`).

**Dialog / Sheet** — 8px radius, `shadow-xl`, 24px padding, title `title` 18px/500, footer
right-aligned actions on a subdued strip.

**Navigation (app)** — 240px sidebar on `muted` (neutral-25) with right hairline. Groups with
eyebrow labels. Items 32px, 14px/500, icon 16px; active item = white fill + `shadow-xs` +
brand icon. Top bar 56px white with hairline, page context on the left and account menu on
the right.

**Navigation (marketing)** — 72px, wordmark left, 14px links, `Sign in` secondary + primary
CTA right. Transparent over the ribbon, white with hairline after scroll.

## 8. Patterns

- **Page header**: title (`heading-lg`, 300) + optional two-tone description line, actions on the
  right (one primary). Single-action pages keep the button on the same row as the title on
  mobile (`inlineActions`); multi-control headers (Overview period + Run SOA) stay stacked.
- **Mobile overlays**: dialogs, alert dialogs, dropdown menus, and selects present as bottom
  sheets under `md` (drag handle + dimmer); desktop keeps centered modals / anchored menus.
- **Framed section**: hairline-bounded block with eyebrow label and content; prefer over
  nested cards.
- **Empty state**: small brand-tinted icon tile, `title`, one muted line, one button.
- **Status color**: overdue → ruby; due soon → lemon; paid → success; missing SOA → orange;
  neutral/info → navy.
- **Card brand color** (credit cards) shows as a 3px left edge or a dot — never fills.

## 9. Do / Don't

Do
- Keep display headings at 300 with negative tracking.
- Use tabular numerals for every amount, date column and count.
- Use hairlines and whitespace for structure.
- Keep one filled brand button per region; others are secondary/outline/ghost.
- Use the gradient only as atmosphere (hero ribbon, 2px card edge, auth backdrop).

Don't
- Use pills for buttons, or radii outside the scale.
- Use bold (700) headings, gradient text in the app, glows, or glassmorphism.
- Put brand color on large surfaces or body text.
- Add explanatory paragraphs to the UI (see `.cursor/rules/21-minimal-ui-copy.mdc`).
- Hardcode hex in components — use tokens.

## 10. Responsive

- Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- App: sidebar from `lg`; below, a 56px top bar with a sheet menu.
- Touch targets ≥ 40px on mobile; table → stacked list rows under `md`.
- Display type steps 56 → 40 → 32 on landing; page titles 32 → 26.
