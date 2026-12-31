---
title: Undo a change
ask: Put it back the way it was
who: admin
covers:
version: 1.0
checked: 2026-12-30
---
# Undo a change

Every published change can be undone. Nothing is ever lost.

## Before you start

Find the change: in GitHub, open **Pull requests** → **Closed**, and look for the one that caused it.

## Steps

1. Open that pull request and click **Revert**. GitHub makes a new pull request that undoes it.
2. Wait for green checks, then open the preview to make sure it looks right.
3. Click **Squash and merge**.

**If the live site is broken and you can't wait:** in the club's Cloudflare account, open **Workers & Pages** → the site → **Deployments**. Find the last good one, open its menu and choose **Rollback**. It's instant. Then revert the pull request too, or the next change brings the problem back.

## Check

- Reload the page on the real site.

## Gotchas

- **Revert the one change, not everything since.** Later changes stay.
- **If GitHub says it can't revert automatically,** a later change touched the same lines. Ask your AI to undo it by hand on a new branch.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from ONBOARDING.md; added the Cloudflare rollback. |
