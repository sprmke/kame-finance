# Kame Finance feature map

`C=.agents/skills/verify-kame-finance/control.mjs`. Baseline: `node $C up`, `node $C doctor` ok, then
`node $C login local` and `node $C click button "Not now"` until no dialog is left (see [sign-in.md](sign-in.md)).

Seed (made by `up` through the app, in an empty database): the user `dev@localhost` ("Local dev") and one card,
**Verify BPI** (BPI, `•••• 4242`, statement day 20, due day 15). No statements (SOA), receipts, Google account or
AI keys.

Conventions: move with the sidebar links (`click link "<name>"`); `open <path>` reloads the page and brings back
**Connect Google**. At 375 the sidebar is behind `click button "Open navigation menu"`. Prove a UI change at 1280
and 375. Check every write with `db`.

| Feature                        | Route                     | File                               |
| ------------------------------ | ------------------------- | ---------------------------------- |
| Sign in with the local account | `/login`                  | [sign-in.md](sign-in.md)           |
| Overview                       | `/dashboard`              | [overview.md](overview.md)         |
| Credit cards                   | `/dashboard/credit-cards` | [credit-cards.md](credit-cards.md) |
| SOA (statements)               | `/dashboard/soa`          | [soa.md](soa.md)                   |
| Settings                       | `/dashboard/settings`     | [settings.md](settings.md)         |

Not mapped yet: Reminders (`/dashboard/reminders`), Receipts (`/dashboard/receipts`, upload needs a file
command), Automations (`/dashboard/automations`), a statement's detail (`/dashboard/soa/[periodId]/[statementId]`,
needs a statement, which needs Gmail), `/register`.
