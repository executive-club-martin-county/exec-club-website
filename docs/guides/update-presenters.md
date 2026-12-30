---
title: Update the presenter schedule
ask: Jane is presenting on January 20
who: anyone
covers:
- src/data/presenters.json
version: 1.0
checked: 2026-12-30
---
# Update the presenter schedule

The Presentations page reads `src/data/presenters.json`. An empty list hides its section.

## Before you start

Add a row only when the club has confirmed the talk.

## Steps

Add a row to `upcoming`:

| Field | What it is |
|---|---|
| `when` | `January 20, 2027` |
| `type` | `member` or `nonprofit` |
| `member` | the member's `slug`, or `null` |
| `who` | a name, used when `member` is `null` |
| `topic` | what the talk is about |
| `recap` | a post's `slug` once the recap is published, or `null` |

After the talk, move the row to `past`. When the recap is published, set `recap`. See [Publish an article or recap](publish-a-post.md).

## Check

- The talk shows on the Presentations page, and on the member's own page.

## Gotchas

- **Rows don't move by themselves.** Look for past dates in `upcoming` whenever you open this file, and move them.
- **The date has to be a day the club meets.** Check that it's a Wednesday.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from the site-maintenance skill. |
