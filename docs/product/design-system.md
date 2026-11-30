# Kame Finance Design System

Canonical tokens and component rules live in the repo root **[`DESIGN.md`](../../DESIGN.md)** — a Stripe-derived system (live `--hds-*` tokens from stripe.com, Nov 2026).

This page is the short product-facing summary. Prefer `DESIGN.md` when implementing UI.

## Brand identity

| Element | Value |
| --- | --- |
| Product name | **Kame Finance** |
| Mark | Concept 05 — purple tile, two white shells, orange→pink accent (`/brand/kameFinanceIcon.svg`) |
| Tone | Financial infrastructure — calm ink, single blurple action, sparse chrome |
| Primary metaphor | Money in motion — automation that pays attention to due dates |

## Color tokens

Defined as HSL CSS variables in `apps/web/src/app/globals.css`. Use semantic Tailwind classes (`bg-background`, `text-foreground`, `bg-primary`, tone utilities).

| Role | Notes |
| --- | --- |
| Primary (blurple) | CTAs, active nav — `#533afd` family |
| Ink / neutrals | Deep navy ink on white (light); charcoal zinc canvas (dark) |
| Accents | Orange → magenta → violet ribbon for atmosphere only; tone-* for status washes |
| Success / danger | Dedicated success green and ruby/danger — not brand purple |

Light and dark themes are both required.

## Typography

| Role | Font | Usage |
| --- | --- | --- |
| Sans | **Inter** (`--font-sans`) | UI, headings (often weight 300–500 with negative tracking) |
| Mono | **Source Code Pro** (`--font-mono`) | Amounts (`num`), codes, keywords |

Load via `apps/web/src/lib/fonts.ts` and `next/font/google`.

## Layout & density

- Dashboard content frame ≈ max **1264px**; subdued canvas beside a grouped sidebar
- Cards: ~6px radius, hairline borders; buttons: ~4px radius
- Stat strips: joined cells (`statGridClassName`)
- Minimal UI copy — labels, badges, data; no unsolicited helper paragraphs

## Key components

| Component | Path |
| --- | --- |
| Brand mark / logo / ribbon | `@/components/brand/*` |
| Auth shell | `@/components/layout/AuthPageShell` — split brand panel + form; theme toggle |
| Dashboard shell | `@/features/dashboard/components/{DashboardSidebar,DashboardTopBar,AccountMenu,MobileDashboardNav}` |
| Page header / sections | `@/components/shared/DashboardPageHeader` (`inlineActions` for single-CTA pages on mobile), `DashboardSection` |
| Mobile overlays | Dialog / AlertDialog / DropdownMenu / Select → bottom sheets under `md` via `@/components/ui/mobile-sheet-surface` |
| Settings cards | `@/components/shared/SettingsCard` |
| Choice rows | `@/components/shared/ChoiceButton` |
| Card chip / face | `@/lib/credit-cards/CardVisual` |
| Marketing landing | `@/features/marketing/components/*` |

## Rules

1. **Theme**: All UI must support light and dark.
2. **No hardcoded emerald/teal** for brand — use `--success` for positive states.
3. **No Kame Homes copy** — product is Kame Finance only.
4. **Minimal UI copy** — see `.cursor/rules/21-minimal-ui-copy.mdc`.
5. **Charts**: Use Stripe accent chart tokens (`chart-1` …) from `lib/charts/palette.ts`.

## References

- Spec: [`DESIGN.md`](../../DESIGN.md)
- Redesign plan / research: [`docs/temp/stripe-redesign-plan.md`](../temp/stripe-redesign-plan.md)
- Tokens: `apps/web/src/app/globals.css`
- Tailwind: `apps/web/tailwind.config.ts`
- UI rules: `.cursor/rules/13-ui-ux-design.mdc`

## Superseded

[`docs/rebuild/design-system.md`](../rebuild/design-system.md) (AtomIQ greenfield draft) is **superseded** by `DESIGN.md` and this page.
