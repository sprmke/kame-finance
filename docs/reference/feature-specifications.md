# Feature Specifications

**Status:** Stub. Add per-feature specs as modules are implemented.

## Credit cards module

See `docs/temp/pay-credit-cards-migration.md` and `.cursor/rules/18-credit-cards-module.mdc` for legacy behavior and porting requirements.

### Manual SOA upload

- **Upload:** `POST /api/soa/manual-upload` stores the file; `soa.processManualUpload` parses it.
- **Inputs:** `periodId`, `storagePath`, `originalFileName`, optional `mimeType`, `forceMonth`/`forceYear`, `allowOutOfRange`.
- **Alignment:** statement date (else due date) vs the period range. In-range months persist immediately; out-of-range or unknown month returns `needs_confirmation`.
- **Parse path:** PDF unlock with card passwords → text/OCR → bank parsers → AI fill. UnionBank box-drawing rules stay on the pdf.js text layer (they are not a broken font). RCBC total due is the amount next to minimum payment due, not a larger year-to-date figure on the same page. Images use AI vision (Gemini, Groq fallback). Settings `ai_api_keys` required for AI. OCR uses vendored Tesseract WASM (`prepare-server-native`); if WASM is missing or OCR exceeds `SOA_OCR_TIMEOUT_MS`, the run continues with pdf.js text instead of hanging.
- **Card assignment:** detect issuer + last-4 from the statement (text/OCR/AI). Prefer an existing card for that bank when the printed last-4 is an internal account suffix (e.g. BPI `…0657`) or when the period already has an unavailable/blank SOA slot for that issuer — update that row for the statement month instead of creating a duplicate bank card. If that card is not on the user’s list yet (and no single issuer slot fits), create it (`creditCardService.ensureForManualUpload`) using the unlock password when available and due day from the SOA due date. Soft-deleted matches are restored. Ambiguous last-4 across multiple cards of the same bank is rejected — not assigned to a random card. Consolidated statements that list supplementary cards (`<card no> - <holder>`, e.g. BPI `418898-4-90-3210657`) resolve to the principal card — the holder also named in the statement header. Letter-spaced pdf.js text (`B P I   A M O R E`) is collapsed before issuer/last-4 detection. OCR is capped at 3 pages on Vercel, so when the OCR text has no card number (or fewer transactions) the pdf.js text layer is used instead. Persisted identity is `(issuer, last-4, statement month/year)` — re-uploads for the same period merge/update that row.
- **Dates:** statement/due dates accept ISO (`YYYY-MM-DD`) and display (`Mon DD, YYYY`); invalid overflow dates (e.g. Feb 31) are ignored.
- **Upload safety:** MIME is sniffed from file bytes (empty `Content-Type` is not trusted). `storagePath` must belong to the authenticated user.
- **Persist:** same `soa_statements` / `soa_transactions` / `due_entries` path as Gmail runs (`sourceMessageId` prefix `manual:`). One statement row per card per billing period; leftover duplicates (two Gmail messages for the same card, or a placeholder beside a later parsed row) are collapsed on persist and when a period is listed or opened.

### Manual SOA entry

- **Procedure:** `soa.createManualEntry`.
- **Inputs:** `periodId`, `creditCardId`, `statementMonth` / `statementYear` (must fall inside the period), `statementDate`, `dueDate`, `minimumDue`, `totalDue`, and optional `transactions` (`date`, `description`, `amount`, `credit`, optional `categorySlug`).
- **Summary only:** with no transactions, total due and minimum due are the amounts entered. An existing statement for that card and month keeps its transaction lines.
- **With transactions:** total due is the net of the lines (charges add; credits, `(CR)` amounts, and payment descriptions subtract; result is clamped at zero) and replaces that statement’s lines. Minimum due stays user-entered and must be less than or equal to total due.
- **Stored shape:** same `soa_statements` / `soa_transactions` columns as a parsed SOA. New rows use `sourceEmailSubject` `Manual entry`. Category is `manual` when chosen, otherwise the existing rules. Due upsert, interest-from-lines, and statement/due-day sync run the same way as upload.

- Card create requires `statementDay` and `dueDay` (integers 1–31); card edit requires both in the UI.
- Advanced settings include optional `cardNetwork`: Visa, Mastercard, American Express, JCB, UnionPay, or Diners Club. Stored as `credit_cards.card_network`; unset stays null.
- **Issuers:** create/edit bank picker uses `PH_BANK_ISSUERS` (grouped e-wallets with credit cards, digital banks, traditional banks). Validation is `z.enum(BANK_ISSUERS)` on create/update. Dedicated SOA parsers remain Metrobank, RCBC, BPI, Unionbank; other issuers use generic or tailored Gmail search, generic parse, and AI extract.
- **Maya Gmail search:** the card's SOA subject is the phrase Gmail matches, so `Your Maya Black Credit Card billing statement` hits `… billing statement is now available`. A blank subject searches that phrase and `Your Maya Credit Card billing statement`. Security-deposit mail (`security deposit billing statement`) is excluded. The statement month is the email's received month (`after`/`before`); Maya writes the period as `YYYY-MM-DD` (`2026-09-11 to 2026-10-10`), not `October 2026`.
- **Maya SOA parse:** summary labels (`Total amount due`, `Minimum amount due`, `Due date`) are drawn as vectors and are absent from the PDF text layer. The parser reads `Billing date: 10 October 2026`, the `30 Oct 2026  6,577.79 PHP` pair (due date and total), the next amount (minimum), and transaction rows shaped `Description  718.00  11 Sep  13 Sep`. A saved statement with no due date and no total is parsed again on the next SOA run.
- **PH e-wallets vs credit products (catalog policy):** only brands that issue a credit **card** with billing statements are listed under **E-wallets** — today **Maya** (`maya`, Maya Black billing email). **MariBank** Mari Credit Card uses the existing **digital bank** row. **GCash GCredit** is a CIMB-backed credit line (email SOA, in-app Manage Credit), not a GCash-branded card issuer here. **GrabPay**, **ShopeePay**, and **Coins.ph** have no credit-card product in public sources checked for this update.
- Parsed SOA statements fill a missing `dueDay` from due-date history and a missing `statementDay` from statement-date history (most frequent calendar day; latest wins ties). New SOA persist refreshes both from history when null.
- The monthly expected statement/due dates clamp to the month’s last day.
- The open billing month is the current calendar month plus `gmailMonthOffset`. Reminders and receipts list that month with one placeholder per registered card and do not open the next month early. `estimatedDueYmdForStatementMonth` keeps the due date in the statement month when the due day is after the statement day; otherwise the due date is the next month and the row still groups under the statement month (`statementMonthForDueYmd`).
- `expected-due-entry.service` seeds an `expected` due row for the open month as soon as the card has no parsed SOA, including before the statement date and before the payment reminder window. A row whose billing month is after the open month is removed. Before the statement date the row is **Pending** and the missing-SOA warning stays hidden. On or after the statement date, `creditCards.list` and reminder cards return `soaMissing`. The **SOA missing** badge appears on the cards table and grid, overview, reminder due cards, SOA period table and cards, statement detail, and receipt slots. Copy on those cards: “Statement date passed. SOA not available.” Reminder due cards always show minimum and total due (`-` until an amount exists). Past-due and reminder-start lines share one full-width row. **View payment** sits above **Mark paid** or **Mark unpaid** and stays disabled until a receipt is linked.
- During the configured reminder window, an active card without an SOA-backed due entry can also get an `expected` due entry for an earlier month (unchanged overdue follow-up). That path never creates a statement month after the open one.
- Expected entries show missing-SOA guidance, generate reminders/calendar events, and cannot be marked paid.
- **SOA run + Google Calendar:** when `createCalendar` is on, `buildCalendarRowsForSoaRun` (`lib/soa/calendar-sync-rows.ts`) syncs parsed rows plus estimated due dates for every active card missing a statement in each month of the run. Event descriptions use `notification-body` copy: waiting for SOA during the billing period, or upload/check-bank after the statement period end date. Each event fingerprint includes that due date (`pay-cc:{issuer}:{last4}:{dueYmd}:D-n`). When a statement replaces an estimate — including a different day in the same month — `reconcileDueEvents` deletes events for due dates that are no longer on a due entry, creates the D-4…D-0 series for the statement date, and marks that series paid when the due is paid. The same cleanup runs when an expected due row is removed or its date changes.
- **Re-run skip:** `runPipeline` accepts `skipExistingCards`. **Re-run** hides Period, month, and year and uses the period already open. The dialog shows **Skip cards with SOA** only from **Re-run**, default on. For each month in the range, a card with a real `soa_statements` row (`soaUnavailable` is not true) is left out of Gmail search and parse. Unavailable placeholders are retried. New statements still persist, refresh dues, and follow the Telegram, Slack, and Calendar toggles. Cards that were skipped are omitted from estimated calendar events so an existing statement is not replaced with a missing-SOA event. The summary PDF still includes the saved statements.
- SOA ingestion upgrades the same card/month entry to `source = soa`.
- **Zero balance:** when total and minimum due are `0.00`, the due is marked paid with no receipt. Statement ↔ due/receipt matching uses `statementPeriodKey` (billing month) only — never the due-date calendar month — so a prior cycle whose payment due falls in this month cannot show as this statement’s Paid receipt.
- **Settlement badge:** SOA period/detail show **Fully paid** (total due covered or zero balance), **Partial** (any recorded payment short of total, including minimum-only), or **Unpaid**. Reminder suppression still uses `paidAt` (minimum or full threshold).

### Receipts

- Page upload matches a card from the image and records the payment on the open due.
- A multi-file upload asks **One payment** or **Separate payments** before anything is recorded. One payment counts that set once and still stores every image. Separate payments records each amount. One file skips the choice. Receipts, Reminders, and SOA period uploads share it.
- A filled card’s menu **Add receipt** sends that statement’s `dueEntryId`, so the file stays on that bank and month. The attach still runs after the due is fully paid. A separate-payment upload adds each amount to the paid total. A one-payment upload counts that set once. A receipt with no readable card number uses the statement’s last-4.
- **Card info** on a placeholder or uploaded receipt lists name, masked card number, card type, min due, total due, statement date, and due date. Copy writes the full card number (digits only), amounts without currency or commas, and dates as `YYYY-MM-DD`. A missing full number cannot be copied.
- A placeholder with no statement file shows **SOA not yet available** in place of Pending. The SOA control stays disabled and does not open the preview. Upload remains available. After the statement date with still no SOA, the slot keeps the **SOA missing** badge.

### SOA transaction dates

- **One parser for every surface:** `lib/soa/transaction-dates.ts` (`parseTransactionDate`, `formatTransactionDateToken`, `transactionDateSortKey`) is the single source of truth for turning a stored `soa_transactions.date` into display text and sort order. The Transactions table, Analytics drill-down, and summary PDF all read from it.
- **Every issuer prints month first.** RCBC and Unionbank store `MM/DD/YY` (`SALE DATE 11/03/26` = 3 November), Metrobank `MM/DD`, BPI month names, and Maya day-first month names (`11 Sep`). Never assume `DD/MM`; a day-first read shows 3 November as "Mar 11" and pushes days 13–31 into a raw fallback.
- **Display:** a posted/transacted pair renders as `Oct 29, 2026 / Oct 30, 2026` (year included when the statement supplies one, `Sep 25` for Metrobank's yearless `MM/DD`).
- **Sort:** `transactionDateSortKey` sorts chronologically by resolved year/month/day, not by comparing raw strings, and keep undated rows last in both directions.

### SOA period analytics

- **Analytics tab:** category breakdown + distribution donut (analyzed spend only).
- **Drill-down:** clicking a category row, donut slice, or legend item replaces the breakdown with that category’s transactions on the same card. Each row uses the same category dropdown as the transactions table (`updateTransactionCategory`, including add-category). Saving a new category refreshes the breakdown, donut, and overview. The URL is `?tab=analytics&category=<slug>` (built-in or `u_` custom slugs). **Back** or Escape restores the breakdown and drops `category`. Overview **Spend by category** for a month uses the same URL on that month’s SOA period. A year view does not drill down.
- Transactions match the chart totals (positive spend in that slug). Multi-card periods show bank + last-4 on each row.

## Platform

- Reminders: generic engine with `relatedEntityType` / `relatedEntityId`
- Automations: Supabase Cron + `automation_runs` logging
- Integrations: per-user OAuth and webhook config. Google login requests offline Gmail/Calendar access without forcing consent on every visit; Settings reconnect / add-account uses `prompt=consent` so Google issues a refresh token. Access-token refresh is written back to `accounts` so cron (SOA check, payment reminders) does not depend on a browser session. **Run SOA** loads those tokens from `accounts` into the Gmail client (`prepareSoaWorkdir` + per-mailbox switcher) before searching mail — reconnecting Google is enough; a second login is not required for each run.
