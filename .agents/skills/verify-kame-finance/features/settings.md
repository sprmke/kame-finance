# Settings

`/dashboard/settings` holds the user's integrations (Google, Telegram, Slack), AI provider keys for receipt
checks, the SOA early-run day and transaction categories.

## Sub-features

- Integrations: **Connect Google**, Telegram (Bot token, Chat ID, Web link, **Save Telegram**), Slack (Webhook URL,
  **Save Slack**)
- AI: Claude, OpenAI, Gemini and Groq key fields, each with Save and **Test**
- SOA: Early run reminder, **Day of month** (default 20), **Save**
- Categories: custom categories (Category name, Add, **Delete <name>**) and keyword rules

## How to get to it (user POV)

Sidebar **Settings** (bottom left; on phone inside **Open navigation menu**).

## Driving it with control.mjs

Preconditions: [sign-in.md](sign-in.md).

| Action         | Command                                                                       | Proof                                                                            |
| -------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Open           | `node $C click link Settings`                                                 | `"url"` ends in `/dashboard/settings`; `snapshot` has `heading "Settings"`       |
| Add a category | `node $C fill "Category name" "Verify groceries"`, then `node $C press Enter` | toast, and `listitem` `Verify groceries` with `button "Delete Verify groceries"` |
| Side effect    | `node $C db "select label from user_transaction_categories"`                  | one row, `Verify groceries`                                                      |
| Capture        | `node $C screenshot --name settings`                                          | PNG path in `"file"`                                                             |

## Gotchas

- Two buttons are named **Add** (categories and rules), so `click button Add` fails as ambiguous: submit the
  category with `press Enter` from its field.
- Never type a real token, webhook or AI key. **Test** calls the provider, so it needs a real key: not provable
  locally.
