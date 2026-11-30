<img src="./docs/screenshots/logo.png" alt="Kame Finance logo" width="88" />

# Kame Finance

**A business automation platform for reminders, scheduled jobs, notifications, and integrations — with Philippine credit card SOA workflows as the first module.**

Track statement-of-account PDFs from Gmail, parse dues across multiple PH banks, send Telegram/Slack reminders, validate payment receipts with AI, and mark cards paid from the dashboard or bot. Built with **Next.js 15**, **tRPC**, **Drizzle**, **Supabase**, and **Bun**.

<p align="center">
  <img src="./docs/screenshots/landing-hero.png" alt="Kame Finance marketing landing page" width="900" />
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#tech-stack">Tech Stack</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind-3-38bdf8?style=flat-square&logo=tailwindcss" alt="Tailwind" />
  <img src="https://img.shields.io/badge/tRPC-11-2596BE?style=flat-square" alt="tRPC" />
  <img src="https://img.shields.io/badge/Drizzle-ORM-000?style=flat-square" alt="Drizzle ORM" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Bun-F9F1E1?style=flat-square&logo=bun" alt="Bun" />
  <img src="https://img.shields.io/badge/Vercel-000?style=flat-square&logo=vercel" alt="Vercel" />
  <img src="https://img.shields.io/badge/Google-OAuth-4285F4?style=flat-square&logo=google" alt="Google OAuth" />
</p>

---

## Features

### Credit cards & SOA

- **Card CRUD** — encrypted PDF passwords, recurring due day, per-card Gmail routing, bank issuer config
- **SOA pipeline** — Gmail fetch → PDF unlock/parse → summary PDF → Postgres upsert
- **Bank parsers (PH)** — Metrobank, RCBC, BPI, Unionbank; OCR fallback when PDF text is unusable
- **Manual SOA upload** — drag-and-drop PDF or image; auto-detects bank and statement period
- **Period workspace** — Overview, Cards, Transactions, and Analytics tabs per billing cycle
- **Transaction categories** — built-in labels, custom categories, keyword rules, AI categorization

### Due tracking & reminders

- **Due entries** — minimum/total due, paid status, partial payments, multi-receipt sums
- **Mark paid / unpaid** — dashboard UI, Telegram webhook, receipt AI validation
- **Scheduled reminders** — default daily jobs for payment alerts and SOA Gmail checks
- **Preventive due entries** — fallback rows when the reminder window opens without a parsed SOA
- **Google Calendar** — optional due-date events per card cycle

### Receipts & AI validation

- **Multi-file upload** — batch processing with live progress per detected card/bank
- **Gemini / Groq vision** — validates payment screenshots against due amounts
- **Telegram bot** — send receipt photos to mark cards paid from chat
- **Month view** — receipts grouped by SOA statement period

### Integrations & automations

- **Multi Google/Gmail accounts** — link additional inboxes without switching sessions
- **Telegram & Slack** — outbound notifications and inbound mark-paid via webhook
- **Automation jobs** — cron-style scheduling with run history and manual trigger
- **Supabase pg_cron + Vercel** — daily dispatch for due jobs and SOA pipeline

### Dashboard

- **Overview** — statement paid %, minimum met per card, attention list, spend summary
- **Settings** — integrations, AI API keys, transaction category rules
- **Light / dark mode** via `next-themes`
- Public `/` landing — dashboard routes require Google sign-in

---

## Screenshots

|                       Landing                        |                  Sign in                   |
| :--------------------------------------------------: | :----------------------------------------: |
| ![Landing page](./docs/screenshots/landing-hero.png) | ![Sign in](./docs/screenshots/sign-in.png) |

### App previews

|                   Overview                    |                     Credit cards                     |
| :-------------------------------------------: | :--------------------------------------------------: |
| ![Overview](./docs/screenshots/overview.png) | ![Credit cards](./docs/screenshots/credit-cards.png) |

|                SOA                 |                    Reminders                     |
| :--------------------------------: | :----------------------------------------------: |
| ![SOA](./docs/screenshots/soa.png) | ![Reminders](./docs/screenshots/reminders.png) |

|                   Receipts                    |                   Settings                    |
| :-------------------------------------------: | :-------------------------------------------: |
| ![Receipts](./docs/screenshots/receipts.png) | ![Settings](./docs/screenshots/settings.png) |

|                        Overview (dark)                         |
| :------------------------------------------------------------: |
| ![Overview dark](./docs/screenshots/overview-dark.png) |

More captures and regenerate notes: [`docs/screenshots/README.md`](./docs/screenshots/README.md).

---

## Tech Stack

| Layer     | Technology                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| Framework | [Next.js 15](https://nextjs.org/) (App Router, Turbopack)                                                       |
| UI        | [React 19](https://react.dev/), [Tailwind CSS 3](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/) |
| API       | [tRPC 11](https://trpc.io/) + [TanStack Query 5](https://tanstack.com/query)                                    |
| Database  | [Supabase Postgres](https://supabase.com/) + [Drizzle ORM](https://orm.drizzle.team/)                           |
| Auth      | [NextAuth 5](https://authjs.dev/) — Google OAuth (Gmail + Calendar scopes)                                      |
| Storage   | [Supabase Storage](https://supabase.com/storage) (SOA PDFs, receipts)                                           |
| PDF / OCR | pdfjs-dist, qpdf-wasm, Tesseract.js, pdfkit                                                                     |
| AI        | Gemini / Groq (receipt validation, SOA extraction, transaction categorization)                                  |
| Monorepo  | [Turborepo](https://turbo.build/) + [Bun](https://bun.sh/)                                                      |
| Hosting   | [Vercel](https://vercel.com/) — [kame-finance-web.vercel.app](https://kame-finance-web.vercel.app)              |
| Toasts    | [Sonner](https://sonner.emilkowal.ski/)                                                                         |
| Forms     | React Hook Form + Zod                                                                                           |

Product and technical documentation live in [`docs/`](./docs/). Brand assets: [`docs/architecture/brand-assets.md`](./docs/architecture/brand-assets.md).

---

## License

Private / personal use.

---

<p align="center">
  Built for operators who want reminders, SOA parsing, and payment tracking in one place — not scattered scripts and inbox tabs.
</p>
