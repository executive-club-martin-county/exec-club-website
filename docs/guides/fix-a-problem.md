---
title: Fix a problem
ask: The website is down, or the form isn't sending
who: anyone
covers:
- src/live-check.mjs
- src/build.mjs
- src/data/site.json
version: 1.0
checked: 2026-12-30
---
# Fix a problem

Find the problem before changing anything.

## Before you start

Ask what they saw, on which page and when. Then open that page yourself.

## Steps

1. Run `npm run live-check`. It tests the club's real address from the outside and only reads.
2. Match what you found:

| What's wrong | Likely cause | What to do |
|---|---|---|
| The whole site is down or shows a security warning | The domain or Cloudflare | Tell an admin right away. Don't edit the repository; the cause isn't here. |
| One page is wrong or broken | The last change | [Undo a change](undo-a-change.md), then fix it calmly on a new branch |
| A change was merged but doesn't show | The browser kept an old copy, or the publish failed | Reload. After ten minutes, an admin looks at **Deployments** in Cloudflare. |
| Nobody got a form email | Spam, a limit or a setting | The entry is saved. See [Forms](forms.md). |
| Club email stopped working | The domain's mail records | Tell an admin. `live-check` shows which record changed. |
| The check fails on your branch | Something in the change | Read the message. It names the file and the problem. Fix that, never the check. |
| The site isn't on Google | It's new, or `listedInSearch` is off | `live-check` says whether Google may list it. New sites can take weeks. |

3. If you fixed something in the repository, open a pull request as usual.

## Check

- Run `npm run live-check` again after it's published.

## Gotchas

- **The `pages.dev` addresses are hidden from Google on purpose.** Only the club's own address is listed.
- **`live-check` fails until the club's address points at this site.** If every address says "not the new site," the domain hasn't been switched yet.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. |
