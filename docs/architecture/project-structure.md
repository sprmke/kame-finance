# Project Structure

See also `.cursor/rules/02-architecture.mdc` for the canonical layout.

## Monorepo

```
kame-finance/
├── apps/web/                 # Next.js dashboard (local port 3005)
├── packages/                 # Shared packages (database, types, ui, emails, …)
├── docs/
├── scripts/                  # Local setup, port helpers, CLI migration
├── .vscode/                  # Run tasks, launch configs, editor settings
└── .cursor/                  # Rules, skills, hooks, agents
```

## App (`apps/web/src`)

| Path                  | Purpose                                      |
| --------------------- | -------------------------------------------- |
| `app/`                | Routes only                                  |
| `features/marketing/` | Landing page sections (header, hero mock, bento, footer) |
| `features/dashboard/` | Feature modules (credit-cards, reminders, …) |
| `features/shared/`    | Shared auth forms/hooks                      |
| `components/ui/`      | shadcn/Radix primitives                      |
| `components/brand/`   | BrandMark, BrandLogo, BrandRibbon            |
| `components/shared/`  | Page chrome, settings cards, skeletons, dialogs |
| `components/layout/`  | AuthPageShell and related layout shells      |
| `lib/`                | db, api client, auth, env, CardVisual, charts |
| `server/`             | tRPC, services, jobs                         |

## Credit cards module

`features/dashboard/credit-cards/` + `server/services/soa*.ts` + routers `credit-cards`, `soa`.

## Legacy CLI

`automated-tasks/pay-credit-cards/` — port into services; do not extend CLI long-term.
