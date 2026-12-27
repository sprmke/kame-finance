# Overview

`/dashboard` sums up one statement period (default: this month): totals from that month's statements, cards
missing a statement, and a link to run SOA.

## Sub-features

- Period picker: **Previous month**, **Next month** (disabled on the current month), month or year chooser
  (`?grain=month&year=&month=`)
- Status banner ("SOA missing. 1 card past the statement date without an SOA.") with **View due dates**
- Empty state "No SOA for <month>" with **Run SOA**

## How to get to it (user POV)

Sign in, or the logo or **Overview** in the sidebar.

## Driving it with control.mjs

Preconditions: [sign-in.md](sign-in.md).

| Action          | Command                                 | Proof                                                                                                                              |
| --------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Open            | `node $C click link Overview`           | `"url"` ends in `/dashboard`; `snapshot` has `heading "Overview"`                                                                  |
| Read            | `node $C snapshot`                      | `button "<this month> <year>. Choose month or year"` for the current month in Asia/Manila (e.g. `December 2026`), `No SOA for ...` |
| Previous period | `node $C click button "Previous month"` | `"url"` has `grain=month&year=<year>&month=<n>` for the month before (e.g. `year=2026&month=11` from December 2026)                |
| Capture         | `node $C screenshot --name overview`    | PNG path in `"file"`                                                                                                               |

## Gotchas

- The seed has no statements, so every period shows the empty state. Totals and charts need a statement, which
  needs Gmail (off locally): not provable yet.
- Whether the "SOA missing" banner shows depends on today's date against the card's statement day 20.
