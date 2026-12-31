---
title: Review and publish a change
ask: Is this change ready to go live?
who: admin
covers:
- .github/workflows/check.yml
version: 1.1
checked: 2026-12-31
---
# Review and publish a change

Nothing goes live until a club admin merges it. This takes about two minutes.

## Before you start

Open the pull request in GitHub. You don't need to read the code.

## Steps

1. **Read the description.** It should say what changed, which guide was used and what's still missing.
2. **Look for green checks** at the bottom. GitHub won't let a change be merged until the one named `check` passes. If it's red, ask the volunteer's AI to fix it.
3. **Open the preview link** from Cloudflare, on your phone. Look at the page that changed, and at the home page.
4. **Ask yourself:** Is it true? Did the right person ask for it? Would the member be happy with it?
5. **Check "When to merge."** Merging publishes right away, so wait if the change starts on a later date.
6. **Merge:** click **Squash and merge**, then **Confirm**. The site updates in a few minutes.

An AI can walk you through this and check the preview, but the decision is yours. An AI never merges on its own.

## Check

- Open the page on the club's real address and reload it.

## Gotchas

- **The check is waiting and never starts.** If GitHub shows a button to approve the run, look at who opened the pull request, then click it. If there's no button, see whether GitHub is having an outage at `githubstatus.com`, and wait if you can.
- **An admin can publish without the check,** using the bypass option next to the merge button. That's for one case: GitHub is down, the change can't wait, and `npm run check` passed on the branch somewhere else. Never use it on a red check. Say in the pull request that you did it and why.
- **Green checks don't mean the facts are right.** They catch broken links, prices, phone numbers and unfinished text. Only a person can say whether the breakfast really moved.
- **Look at who opened it.** If you don't recognize them, don't merge. Anyone with a GitHub account can propose a change to a public repository.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created from "How a change happens" in ONBOARDING.md. |
| 1.1 | 2026-12-31 | GitHub now requires the check. When an admin may publish without it. |
