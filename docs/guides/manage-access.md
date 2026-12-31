---
title: Give or remove access
ask: Set Tom up so he can edit the website
who: admin
covers:
version: 1.1
checked: 2026-12-31
---
# Give or remove access

For the admin who decides who can change the website.

## Before you start

You need to be an owner of the club's GitHub organization. The volunteer needs a free GitHub account; ask for their username.

## Steps

**Give access:**

1. In GitHub, open this repository → **Settings** → **Collaborators** → **Add people**.
2. Enter their username and choose **Write**.
3. Send them the link to [Start here](../start-here.md). That page is all the training they need.

**Approve their AI tool:** the first time someone uses a new one, GitHub may ask an owner to approve it. Allow it for this repository only.

**Remove access:**

1. In the same place, remove them. Their past changes stay in the history.
2. If they were getting form emails, take them off the list. See [Forms](forms.md).
3. If they could sign in to Cloudflare or GitHub as an admin, remove them there too.

**Who should have what:**

| Role | GitHub | Cloudflare |
|---|---|---|
| Volunteer: asks for changes. GitHub won't let them publish. | Write | None |
| Admin: approves and publishes changes | Owner | Super Administrator |

Keep two admins at all times, so the site never depends on one person. Every admin needs two-factor login.

## Check

- The person can open the repository's **Code** button and start a request with their AI.

## Gotchas

- **The invitation expires after seven days.** If they missed it, send it again.
- **Never share one login.** Each person uses their own account, so the history shows who did what.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from ONBOARDING.md. |
| 1.1 | 2026-12-31 | GitHub now lets only admins publish. |
