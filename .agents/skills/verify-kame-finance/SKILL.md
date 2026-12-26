---
name: verify-kame-finance
description: Launch this worktree's Kame Finance on its own local database, sign in with "Continue locally", drive it like a user, read the rows it wrote and capture screenshots. Use to prove a UI or flow change works in the real app before review.
---

# verify-kame-finance

`control.mjs` is a small Node CLI on `playwright-core` (it reuses the Chromium already in
`~/Library/Caches/ms-playwright`; never run `playwright install`). Each command prints one JSON object; `"ok": false`
exits 1 with `error` and `hint`. From the worktree root: `C=.agents/skills/verify-kame-finance/control.mjs`, then
`node $C --help`. Feature map: [features/README.md](features/README.md).

## Launch

```bash
node $C up --dry-run   # what up would do, changes nothing
node $C up             # 15 s with a warm cache, up to 4 minutes cold
```

`up` does, in order:

1. Reuses the shared Docker Postgres `kame-finance-postgres` on `127.0.0.1:5434` (starts it from
   `docker-compose.yml` when stopped).
2. Drops and recreates this worktree's own database, `kame_finance_verify_<hash of the worktree path>`, so two
   worktrees never share data and every `up` starts empty.
3. Applies the migrations (`apps/web/scripts/migrate-deploy.ts`).
4. Starts `next dev` on `127.0.0.1`, on this worktree's sticky port (3500 to 3599, from
   `scripts/dev/ui-web-worktree.sh`, next free one when taken). The env is built for that process only: every key in
   `apps/web/.env.example` is blanked, then `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL` and `ENCRYPTION_KEY` are set
   to local values. `.env.local` is never read, so Google, Gmail, S3, Telegram, Slack and the AI providers are off.
5. Seeds through the app: the user `dev@localhost` ("Local dev") and, through `creditCards.create`, the card
   **Verify BPI** (BPI, Visa, last 4 `4242`, statement day 20, due day 15).

`up` returns `ok` only when `/api/health` is ok, `/login` offers **Continue locally**, and signing in lists the seeded
card from this worktree's database. A second `up` while the app is healthy returns `"reused": true` and changes
nothing; run `down` then `up` for a clean database. Log: `.local/verify/up.log`; state (PIDs with start times, port,
width): `.local/verify/state.json`.

## Doctor

`node $C doctor` is read-only. Drive only when `ok` is true. Checks: the server PID is the one `up` started (same
start time, cwd in this worktree); every listener on the port is in its process group; the Postgres container runs
and publishes 5434; `/api/health` reports the database connected with 0 pending migrations; a local sign-in returns
the seeded user from this worktree's database; `creditCards.list` has **Verify BPI**; the browser and driver, once
started, are ours. `head` vs `upHead` tells you when HEAD moved since `up` (next dev serves the working tree, but
migrations ran at `upHead`: run `down` and `up` after a branch adds one).

## Drive

```bash
node $C login local                       # the only sign-in: dev@localhost via Continue locally
node $C click button "Not now"            # twice after login and after every open: see below
node $C open /dashboard/credit-cards      # paths only, on this worktree's origin
node $C snapshot                          # accessibility tree: roles and names for click and fill
node $C click button "Add card"           # exact name first, then a unique substring
node $C fill "Full card number" "4111 1111 1111 1111"
node $C press Enter
node $C db "select label, last4 from credit_cards"   # one read-only query, 50 rows
```

- Each command checks the page is on this worktree's origin before and after it acts, then waits until requests
  finish and the layout stops changing (`"settled": true`; when false, `pending` lists open requests).
- `errors` lists console errors, page errors, failed requests and HTTP 4xx/5xx from the app seen during the command.
  Any entry is a finding unless the feature's Gotchas expects it.
- One headless Chromium per worktree stays open between commands, so a dialog opened by one command is still open
  for the next. `--width 375|768|1280` resizes it and stays set.
- `db` runs inside a read-only transaction with a 10 s timeout; a write or a second statement fails.
- After `login` and after every `open` (a full page load) the app shows **Connect Google** (Google is off locally).
  Late in the month the dashboard also asks **Run SOA for <next month>?** once per browser. Clear each with
  `click button "Not now"`. Moving with the sidebar links (`click link "Credit Cards"`) keeps the page loaded and
  shows neither again.
- The Next.js dev badge is hidden in the driven browser because it covers the sidebar's bottom link (**Settings**).
  Runtime errors still show up in `errors`.
- Never Google sign-in or a real account; never coordinates.

## Evidence

`node $C screenshot [--name <slug>] [--pr <number>] [--full]` writes a PNG once the layout settles to
`~/Projects/personal-projects/kame-ops/state/evidence/kame-finance-<pr|local>/<HEAD>/<name>-<width>.png` (override the
root with `KAME_EVIDENCE_DIR`; it must be outside the worktree). Pass `--pr` when a PR exists so
`st-agent evidence upload <pr url>` finds the files. Never commit media.

- Drive the real user path (sidebar links, buttons, forms), not tRPC calls or test-only routes.
- Capture the action and the resulting state with `errors` empty, and check the side effect with `db` (the row the
  app wrote), not only the toast.
- Seed data and the local test user only. Google, Gmail, S3, messaging and AI are off locally, so journeys that need
  them fail at that step: the reason goes in that feature's Gotchas. Never weaken a journey to make it pass.

## Cleanup

`node $C down` stops the driver, the browser and the `next dev` process group that this worktree's `up` started,
each only after checking the recorded PID, start time and folder still match. It keeps the database (until the next
`up` recreates it), the shared Postgres container and the evidence. Run it after every failed attempt too.
