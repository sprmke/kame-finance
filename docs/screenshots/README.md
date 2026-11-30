# Screenshots

Portfolio images for the root [README](../../README.md). Captured from the local app at 1440×900 (light unless noted).

| File               | View                         |
| ------------------ | ---------------------------- |
| `logo.png`         | App icon (concept 05)        |
| `landing-hero.png` | Marketing landing            |
| `sign-in.png`      | Auth / sign-in               |
| `overview.png`     | Dashboard overview           |
| `overview-dark.png`| Dashboard overview (dark)    |
| `credit-cards.png` | Credit cards                 |
| `soa.png`          | SOA periods                  |
| `reminders.png`    | Reminders / dues             |
| `receipts.png`     | Receipts                     |
| `settings.png`     | Settings                     |

## Regenerate

With the local UI running (`bun run ui`) and a valid session cookie file:

```bash
bun scripts/dev/capture-readme-screenshots.mjs
```

Defaults: `http://127.0.0.1:3005`, auth state at `/tmp/kame-shots/feedback/auth.json` (create via local sign-in). Override with `BASE_URL` and `AUTH_STATE`.
