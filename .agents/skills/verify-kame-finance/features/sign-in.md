# Sign in with the local account

`/login` signs in with Google in production. Under `next dev` it also offers **Continue locally**, which signs in
`dev@localhost` without a password. That is the only account the skill uses.

## Sub-features

- **Continue locally** (development only), then redirect to `/dashboard`
- **Connect Google** prompt after sign-in, dismissed with **Not now** for this page load
- Account menu (top right on desktop; inside the navigation menu on phone) with **Sign out**

## How to get to it (user POV)

Open any page signed out; the app sends you to `/login`. Click **Continue locally**.

## Driving it with control.mjs

Preconditions: `up` and `doctor` ok.

| Action        | Command                                | Proof                                                                  |
| ------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| Sign in       | `node $C login local`                  | `"url"` ends in `/dashboard`, `"user": "dev@localhost"`, `errors` `[]` |
| Clear prompts | `node $C click button "Not now"`       | repeat until `snapshot` shows `heading "Overview"` and no `dialog`     |
| Check session | `node $C db "select email from users"` | one row, `dev@localhost`                                               |

## Gotchas

- `login local` on an already signed-in browser just lands on `/dashboard`.
- **Connect Google** comes back after every full page load (`login`, `open`), because Google is off locally and the
  dismissal lives in memory. It is expected, not a finding.
- Google sign-in and **Connect Google** need real OAuth: never click them.
