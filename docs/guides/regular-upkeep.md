---
title: Regular upkeep
ask: Is there anything the website needs this month?
who: admin
covers:
version: 1.0
checked: 2026-12-30
---
# Regular upkeep

The site runs by itself. This list keeps the facts current. An AI with this repository open can do most of it: ask "Do the monthly website upkeep."

## Before you start

Whoever owns upkeep is named in [Accounts and owners](../reference/accounts-and-owners.md). If nobody is named, ask the admins to pick someone.

## Steps

**Every month:**

1. Run `npm run live-check` and `npm run check`.
2. Compare `npm run member -- list` with who's really in the club.
3. Remove or update past events and move past talks. See [Events](update-events.md) and [Presenters](update-presenters.md).
4. In Cloudflare, look for form entries that never got an email. See [Forms](forms.md).

**Every January:**

1. Update the officers. See [Update club facts](update-club-facts.md).
2. Review who has access. See [Give or remove access](manage-access.md).
3. Make sure the domain at GoDaddy renews automatically and the card on file is current.
4. Ask members whether their page is still right.

**When `npm run check` says a guide is due for a look:** read it, try its steps, fix what's wrong and update its `checked` date.

## Check

- Tell the admins what you found, even if it's "nothing to do."

## Gotchas

- **An expired domain takes the site and any club email down.** It's the one thing on this list that can't wait.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. |
