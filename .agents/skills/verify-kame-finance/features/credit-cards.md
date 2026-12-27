# Credit cards

`/dashboard/credit-cards` lists the user's cards with billing days, reminder settings and statement status, and
adds or edits a card.

## Sub-features

- Count ("1 card"), **Table view** / **Cards view** toggle
- **Add card** dialog: Bank, Label, Full card number, Statement date, Due date, SOA subject, PDF password,
  **Show advanced settings**
- Per card: **Card actions** menu (table), **Edit card** (cards view), status "Active" / "SOA missing"

## How to get to it (user POV)

Sidebar **Credit Cards** (on phone: **Open navigation menu**, then **Credit Cards**).

## Driving it with control.mjs

Preconditions: [sign-in.md](sign-in.md).

| Action        | Command                                                                                                                                                                    | Proof                                                                               |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Open          | `node $C click link "Credit Cards"`                                                                                                                                        | `"url"` ends in `/dashboard/credit-cards`; `snapshot` has `1 card` and `Verify BPI` |
| Open the form | `node $C click button "Add card"`                                                                                                                                          | `snapshot` has `dialog "Add credit card"`                                           |
| Fill it       | `node $C fill Label "Verify second"`, `fill "Full card number" "4111 1111 1111 1111"`, `fill "Statement date" 5`, `fill "Due date" 25`, `fill "PDF password" verify-local` | each `"ok": true`, `errors` `[]`                                                    |
| Save          | `node $C click button "Add card"`                                                                                                                                          | toast `Card added`, `2 cards`, row `Verify second •••• 1111 ... Stmt 5 · Due 25`    |
| Side effect   | `node $C db "select label, last4, statement_day, due_day from credit_cards order by created_at"`                                                                           | two rows, the second `Verify second`, `1111`, 5, 25                                 |
| Capture       | `node $C screenshot --name add-card-done`, then `--width 375`                                                                                                              | PNG paths in `"file"`                                                               |

## Gotchas

- While the dialog is open, `click button "Add card"` hits the dialog's submit (the page button is hidden from the
  accessibility tree), so the same command opens and saves.
- Use a test card number (`4111 1111 1111 1111`), never a real one. The full number is stored encrypted with the
  `ENCRYPTION_KEY` that `up` made. `up` on a healthy app reuses it with the cards already added; for the seed
  state again (one card, new key, empty database), run `node $C down`, then `node $C up`.
- The view (table or cards) is remembered per browser: a 375 visit switches to cards and 1280 keeps it. Click
  **Table view** to compare rows.
- **Gmail account** in the form needs Google: leave it unset.
