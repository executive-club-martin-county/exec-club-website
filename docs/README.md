---
title: Website guides
version: 1.2
checked: 2026-12-31
---
# Website guides

Everything about running the club's website. **New here? Read [Start here](start-here.md).** It takes five minutes, and it's all the training you need.

## What you can ask for

Tell your AI what you want in your own words. It finds the right guide.

<!-- guides:start (made by `npm run docs`; don't edit by hand) -->
**Anyone:**

| You could say | Guide |
|---|---|
| "Add Jane Doe, a florist in Stuart" | [Add a member](guides/add-a-member.md) |
| "There's no guide for this, or the guide is wrong" | [Add or fix a guide](guides/write-a-guide.md) |
| "The website is down, or the form isn't sending" | [Fix a problem](guides/fix-a-problem.md) |
| "Where did we leave off? Is anything unfinished?" | [Pick up where we left off](guides/pick-up-where-we-left-off.md) |
| "Write up Jane's talk from Wednesday" | [Publish an article or recap](guides/publish-a-post.md) |
| "Jane's new website is doeflorist.com, and here's a new photo" | [Update a member](guides/update-a-member.md) |
| "Add the Tuesday social on February 9" | [Update events](guides/update-events.md) |
| "Jane is presenting on January 20" | [Update the presenter schedule](guides/update-presenters.md) |

**Club admins:**

| You could say | Guide |
|---|---|
| "Add a sponsors page, or make the buttons blue" | [Change a page or the design](guides/change-pages-or-design.md) |
| "Who gets the website inquiries? Add Tom to them" | [Forms and who gets the emails](guides/forms.md) |
| "Set Tom up so he can edit the website" | [Give or remove access](guides/manage-access.md) |
| "Is there anything the website needs this month?" | [Regular upkeep](guides/regular-upkeep.md) |
| "Take Jane Doe off the member list" | [Remove a member](guides/remove-a-member.md) |
| "Is this change ready to go live?" | [Review and publish a change](guides/review-and-publish.md) |
| "Put it back the way it was" | [Undo a change](guides/undo-a-change.md) |
| "We elected new officers, or breakfast moved to 8:00" | [Update club facts](guides/update-club-facts.md) |
<!-- guides:end -->

## Good to know

- [Who the site is for](reference/who-its-for.md): the three audiences, and who comes first
- [Gotchas](gotchas.md): what trips people up
- [Decisions](reference/decisions.md): what's already settled, and why
- [Accounts and owners](reference/accounts-and-owners.md): what the site depends on, and who holds it
- [How the site works](reference/how-the-site-works.md): for developers and AIs

## Not written yet

- **Handover:** moving the accounts from Bridge Ninja to the club's admins. It gets written during the handover, 30 to 60 days after launch.

## How these stay right

- Each task has one guide, and each fact has one home.
- The list above is made from the guides themselves, so it can't miss one.
- `npm run check` runs on every pull request, and GitHub won't publish a change until it passes. It fails if a link is broken, a guide names a file or command that doesn't exist, or something private such as a phone number is on a page.
- It also prints notes, which don't block anything: when a guide's code changed and nobody looked at the guide, and when nobody has checked a guide in six months.
- Whoever finds a mistake fixes it in the same pull request. See [Add or fix a guide](guides/write-a-guide.md).

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. |
| 1.1 | 2026-12-31 | What blocks a change and what only prints a note. |
| 1.2 | 2026-12-31 | Added who the site is for. |
