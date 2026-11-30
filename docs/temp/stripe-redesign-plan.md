# Stripe redesign — plan and research log

Branch: `feat/stripe-design-system`. Canonical spec: [`/DESIGN.md`](../../DESIGN.md).
Scope: UI-only ground-up redesign of every surface. Behaviour, tRPC contracts, routes and
data flows stay the same.

## Research: design-extraction agent skills (Nov 2026)

| Tool / skill | Repo | How it works | Verdict |
| --- | --- | --- | --- |
| `extract-design` (dembrandt) | `dembrandt/dembrandt-skills`, `dembrandt/dembrandt` | Headless Chromium, computed styles, hover states, motion, DTCG/Tailwind/DESIGN.md export, MCP server | **Used.** Best evidence: usage counts, shadows, motion, gradients, surfaced the `--hds-*` token names |
| `brandmd` | `yuvrajangadsingh/brandmd` | Local extractor → lint-valid DESIGN.md, `--tailwind`, `--agent` | **Used** as a cross-check (palette, 4px button geometry) |
| `html-to-design-md` | `aaione/html-to-design-md` | Agent skill; evidence-first, validates with `@google/design.md lint` | Process adopted (evidence → tokens → lint) |
| `designmd` CLI / MCP | `byadityaraj/designmd` | Browser measurement → DESIGN.md or agent SKILL.md | Not needed after the CSS probe |
| awesome-design-md / getdesign.md | `VoltAgent/awesome-design-md` (129k★) | Curated DESIGN.md per brand, incl. Stripe | **Used** for rationale; corrected where stale (pill buttons) |
| `@google/design.md` | `google-labs-code/design.md` | Official DESIGN.md linter | **Used** to validate `/DESIGN.md` (0 errors) |
| `insane-design` | `fivetaku/insane-design` | Fetches CSS, parses custom props, 19-section report | Same idea as our manual `--hds-*` parse |

Highest-fidelity step: downloading stripe.com's CSS and parsing all 1,090 `--hds-*` custom
properties (light + dark pairs). Every color, radius, spacing, shadow and type value in
`DESIGN.md` comes from there.

## Phases

1. **Foundation** — Inter + Source Code Pro via `next/font`; `globals.css` tokens for light and
   Stripe-navy dark; Tailwind scales (brand/neutral/navy/orange/ruby/magenta/lemon/success/error),
   radius, shadow, type and easing tokens; ribbon/frame utilities; legacy utilities remapped
   then removed.
2. **Primitives** (`components/ui`) — button, badge, card, input, password-input, textarea,
   select, label, form, dialog, alert-dialog, sheet, dropdown-menu, tabs, table, tooltip,
   switch, radio-group, avatar, skeleton, separator, sonner.
3. **Shared** (`components/shared`, `components/brand`, `components/layout`) — page header,
   section, stat card/strip, status badge, empty state, table card, view toggle, list toolbar,
   page action bar, confirm dialog, loading spinner, navigation progress, theme toggle,
   workflow progress panel, missing-SOA badge, clickable row, skeletons, brand mark/logo,
   Google reconnect + account select, receipt upload dialogs, AI progress dialog.
4. **Shell** — grouped sidebar on subdued canvas, 56px top bar with page context and account
   menu, mobile top bar + sheet, content frame (max 1264px).
5. **Marketing + auth** — landing (ribbon hero, two-tone headline, bank strip, bento of real
   product mockups, stats band, navy band, CTA, dashed-column footer), login/register,
   auth error.
6. **Feature pages** — Overview; Credit cards (+ form, color picker, issuer select);
   SOA list, period detail (overview/cards/transactions/analytics tabs), statement detail,
   run/manual/upload/edit dialogs; Reminders (due entries, groups, schedules, mark-paid);
   Receipts (board, slots, preview, carousel, validation); Settings (Google, Telegram, Slack,
   AI keys, SOA workflow, categories, rules); Automations.
7. **Charts** — category palette from Stripe accent families.
8. **Verification** — `type-check`, `lint`, `test`, `build`; Playwright screenshots of every
   route in light/dark × desktop/mobile against local Postgres.
9. **Docs** — application inventory, tech stack (fonts), design-system doc, UI rules.

## Surface inventory (all must be redesigned)

Routes: `/`, `/login`, `/register`, `/auth/error`, `/dashboard`, `/dashboard/credit-cards`,
`/dashboard/soa`, `/dashboard/soa/[periodId]`, `/dashboard/soa/[periodId]/[statementId]`,
`/dashboard/reminders`, `/dashboard/receipts`, `/dashboard/settings`,
`/dashboard/automations`, plus every `loading.tsx` skeleton.

Dialogs/overlays: add/edit card, card info, run SOA (+ progress), manual SOA entry, manual
upload month confirm, edit SOA period, categorize with AI (+ progress), mark paid choice,
due action progress, receipt upload (+ batch progress, transaction choice), receipt preview +
carousel, automation form, automation run progress, confirm dialogs, Google reconnect, SOA
advance-run prompt, mobile nav sheet, page action sheet.

## Progress (branch `feat/stripe-design-system`)

Phases 1–7 implemented: foundation, primitives, shared, shell, marketing/auth, feature pages (overview, cards, SOA, reminders, receipts, settings, automations), charts, and aligned skeletons. Docs synced to `DESIGN.md` / `docs/product/design-system.md`.
