---
title: Gotchas
version: 1.0
checked: 2026-12-30
---
# Gotchas

Read this before any change. Each one has caught someone, or would have. Traps that belong to one task are in that task's guide.

If something surprises you, add it here in the same pull request: what you'd expect, what really happens, what to do.

## Privacy

- **Everything in this repository is public,** including branch names, commit messages, pull requests, issues and deleted files. Deleting something later doesn't erase it.
- **Never write why a member left,** even if you were told.
- **Never copy a form entry, a personal email or a phone number here.** Not even as an example. Use Jane Doe and `example.com`.

## Facts

- **"Sounds right" isn't a source.** If the person didn't give you the fact and it isn't on the member's own site, leave it out and say what's missing.
- **Some facts are in more than one file.** The breakfast day is in many. Search for the old fact after you change it. See [Update club facts](guides/update-club-facts.md).
- **One member per profession.** Two people in one seat is a decision for the club, not an edit.
- **An officer's name in `[square brackets]` is a blank waiting for a name.** Don't fill it from a guess or an old page.

## The checks

- **`npm run check` stops on any dollar sign, phone number or email address** in page text. That's on purpose. Reword the page; don't change the check.
- **A failing check is information.** Never delete, skip or loosen a test to get a pass. If you think the check is wrong, say so in the pull request and leave it failing.
- **A test that fails because a real member, event or article changed is a bad test.** Say so in the pull request, and have a club admin's developer or AI fix the test to use made-up names.
- **A passing check doesn't mean the facts are right.** Look at the preview.

## Pages and posts

- **Articles support simple formatting only:** headings, paragraphs, lists, bold, italic, links and quotes. Tables and images inside an article don't work.
- **Don't put videos in this repository.** They won't play on iPhones from here.
- **Don't link the year-end panel notes PDF** from any page. The build stops if you do.

## Working in GitHub

- **Always start from the newest `main`.** An old copy can quietly bring back something that was removed.
- **One request, one pull request.** Mixed changes are hard to review and hard to undo.
- **`.claude/skills` is a link to `.agents/skills`.** Some Windows computers turn it into a plain file. Don't commit that change.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created from what tripped us up while building the site. |
