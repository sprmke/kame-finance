---
name: credit-cards
description: Credit card SOA module for Kame Finance — Gmail SOA fetch, PDF parsing (dedicated Metrobank, RCBC, BPI, Unionbank; other PH banks via generic + AI), due tracking, mark-paid, receipt AI validation. Use when porting pay-credit-cards CLI or building CC UI/API.
---

# Credit Cards Module Skill

## Legacy CLI Source

Reference behavior: `automated-tasks/pay-credit-cards/src/`. Web implementation:

| Legacy file                                                     | Web location                                                        |
| --------------------------------------------------------------- | ------------------------------------------------------------------- |
| `soa-run.ts`                                                    | `lib/soa/run.ts` + `soa.service.ts`                                 |
| `parse-soa.ts`, `parse-transactions.ts`, `pdf.ts`, `bpi-ocr.ts` | `lib/soa/`                                                          |
| `summary-pdf.ts`                                                | `lib/soa/summary-pdf.ts`                                            |
| `gmail.ts`                                                      | `lib/soa/gmail-fetch.ts` + `gmail.service.ts`                       |
| `google-calendar.ts`                                            | `lib/soa/google-calendar.ts` + `google-calendar.service.ts`         |
| `notification-body.ts`                                          | `lib/reminders/notification-body.ts`                                |
| `due-reminders-state.ts`                                        | **Removed** — `due_entries` + `reminder_logs`                       |
| `send-reminders.ts`, `notify.ts`                                | **Removed** — `send-due-reminders.service` + `notification.service` |
| `mark-paid.ts`                                                  | **Removed** — `mark-paid.service.ts`                                |
| `receipt-ocr.ts` (CLI)                                          | `receipt-validation.service.ts` (AI vision)                         |

## Card Configuration

DB table `credit_cards` (replaces `CARDS_JSON`). Loaded via `creditCardService.listForSoaPipeline()` into workdir env for SOA run.

## SOA Run

`tRPC` → `soa.service.runSoaPipeline` → `prepareSoaWorkdir` → `lib/soa/run.ts`.

## Manual SOA entry

Period detail **Add Statement** (More menu) writes a statement without a file. The user picks a credit card (and statement month on a multi-month period), then statement date, due date, minimum due, and total due. Transaction lines are optional and use the saved columns (date, description, amount, category). When lines are present, total due is the net of those lines and minimum due stays editable. `soa.createManualEntry` → `soa-manual-entry.service.ts` upserts `soa_statements` / `soa_transactions` and the due entry for that card and month.

## Manual SOA upload

Period detail **Upload SOA** (More menu) accepts PDF/image when the bank does not email SOA. The same progress dialog as receipt analysis shows upload and parse steps; the client polls `soa.getManualUploadProgress` while `processManualUpload` runs. A batch stores every file first, then analyzes each statement. Detects issuer + last-4 from the file (text/OCR/AI); if that card is not on the user’s list, **auto-creates** it via `creditCardService.ensureForManualUpload`, picks the statement month inside a multi-month period, and prompts when the file is outside the current period. AI (`ai_api_keys`) fills fields parsers cannot read. Persist + due upsert reuse the Gmail pipeline. Uploads are MIME-sniffed; `storagePath` must belong to the user. Upload, password, unknown-card, and save errors stay in the progress dialog.

## Parsing Notes

- **RCBC**: prefer geometry-ordered lines when it improves transaction count
- **OCR fallback (any bank)**: `run.ts` auto-triggers OCR (`lib/soa/pdf-ocr.ts`) for
  ANY issuer once `assessSoaTextQuality` (`lib/soa/text-quality.ts`) flags the pdf.js
  text as unusable (empty, no peso/date tokens, garbled glyphs) — not BPI-only.
  `pickBetterSoaText` chooses OCR vs. original text; `SOA_OCR_FORCE` /
  `SOA_OCR_DISABLE` override per issuer or `all`; legacy `BPI_OCR*` vars remain
  BPI-only aliases. See `apps/web/.env.example`.
  Serverless: `prepare-server-native` vendors `tesseract-core*.wasm` (NFT does not
  trace those binaries from `node_modules`); missing WASM or `SOA_OCR_TIMEOUT_MS`
  skips OCR and continues the run instead of hanging `getRunProgress`.
- **BPI identity**: pdf.js emits BPI text letter-spaced; `lib/soa/letter-spacing.ts`
  collapses it before issuer/last-4 detection. Card numbers print as `6-1-2-7` digits
  (customer number shares the shape but starts with `0`); with supplementary cards,
  `principalCardLast4` picks the holder named in the header. Manual upload remaps that
  account suffix onto the user’s existing BPI card / period unavailable slot
  (`preferExistingIssuerCard`) so uploads update the month’s SOA instead of duplicating
  the bank row.

- **Unavailable SOA**: set `soaUnavailable` flag; UI shows em dash in overview
- **Multi-card completeness**: `run.ts` dedupes downloaded PDFs by `filePath`
  (attachment-level), not `messageId` — a single Gmail message can carry
  multiple card statements as separate attachments; keying on `messageId`
  alone silently drops every attachment after the first. After parsing,
  `findMissingCards` (`lib/soa/soa-coverage.ts`) flags any card whose issuer
  had PDF(s) this period but no row matched its last-4 (wrong/shared password,
  unresolved last-4, etc.) and adds a per-card `unavailableCardRow` placeholder
  instead of letting the card silently disappear from the run.

## Mark Paid

Native `mark-paid.service.ts` — Postgres + `reminder_logs` + calendar. Text: `(\d{4})\s*[-–—]\s*(.+?)\s*[-–—]\s*paid`.

Expected rows (no SOA) cannot be marked paid. **Skip** / **Unskip** (`reminders.skipMonth` / `unskipMonth`) close or reopen that card’s month when nothing is due.

## Receipt AI keys

Settings → `ai_api_keys` (encrypted). Optional platform env keys are used only when `AI_PLATFORM_KEYS=on` (off by default); a user's own keys win.

## Summary PDF

`lib/soa/summary-pdf.ts` — paid column from Postgres via `overview-paid-label.ts` inject.

## Migration Checklist

- [ ] Import cards from CLI via `scripts/migrate-from-cli.ts`
- [ ] Import `due-reminders-state.json` → `due_entries` + `reminder_logs`
- [ ] Compare one month SOA output CLI vs web for each bank
