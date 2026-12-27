# SOA (statements)

`/dashboard/soa` runs the statement pipeline (fetch statement emails from Gmail, read the PDFs, save statements and
due dates) and lists past runs by period.

## Sub-features

- **Run SOA** dialog: Period (**Single month** or **Date range**), Month, Year, after-run switches (Telegram, Slack,
  Google Calendar), **Run**
- Progress dialog "Running SOA" with six steps and a percent
- Runs list by period, then `/dashboard/soa/[periodId]` and a statement's detail page

## How to get to it (user POV)

Sidebar **SOA**, or **Run SOA** on the overview.

## Driving it with control.mjs

Preconditions: [sign-in.md](sign-in.md).

| Action     | Command                                                       | Proof                                                                                                      |
| ---------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Open       | `node $C click link SOA`                                      | `"url"` ends in `/dashboard/soa`; `snapshot` has `No SOA runs yet`                                         |
| Run dialog | `node $C click button "Run SOA"`                              | `dialog "Run SOA"` with `1 active card`, `radio "Single month" [checked]`, this month and year             |
| Run        | `node $C click button "Run"`                                  | `dialog "Running SOA"` with `Run failed` and "Connect Google so we can fetch statement emails from Gmail." |
| Close      | `node $C click button "Not now"`, then `node $C press Escape` | `snapshot` back to `No SOA runs yet`                                                                       |
| No writes  | `node $C db "select count(*) from soa_statements"`            | `0`                                                                                                        |

## Gotchas

- Gmail is off locally, so **Run** always fails at the first step. Expected entries in `errors`: HTTP 500 on
  `/api/trpc/soa.runPipeline` and the matching console errors. Any other error is a finding.
- Because no run can succeed, the period and statement pages, overview totals and payment summaries cannot be
  reached on local data yet.
