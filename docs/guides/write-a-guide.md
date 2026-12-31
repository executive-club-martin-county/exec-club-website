---
title: Add or fix a guide
ask: There's no guide for this, or the guide is wrong
who: anyone
covers:
- src/docs.mjs
version: 1.1
checked: 2026-12-31
---
# Add or fix a guide

The guides stay good because fixing them is part of the job. Do it in the same pull request as the change that showed you the problem.

## Before you start

- **Look for the guide that already covers it.** Add to that one if it fits. One task, one guide.
- **A surprise that isn't tied to one task** goes in [Gotchas](../gotchas.md).
- **A choice someone might question later** goes in [Decisions](../reference/decisions.md), with who made it and when.

## Steps

1. Copy the guide closest to yours, in `docs/guides/`. Name the file for the task: `add-a-sponsor.md`.
2. Fill in the top block:
   - `title`: the task, starting with a verb
   - `ask`: what a volunteer would really say
   - `who`: `anyone`, or `admin` if a club admin has to ask
   - `covers`: the files it describes. When one of those code files changes, the check prints a reminder to look at the guide again. It doesn't block the change.
   - `version` and `checked`: today's date, once you've done the steps yourself
3. Keep the four sections: Before you start, Steps, Check, Gotchas. Stay under a page. Write for someone who has never seen a website's code.
4. Add a row to the table at the bottom each time you change a guide, with the new version.
5. Run `npm run docs`. It adds the guide to the lists in `AGENTS.md` and `docs/README.md`. Never edit those lists by hand.

## Check

- Run `npm run check`.
- Follow the guide from the top, doing only what it says. If you needed something it didn't say, add it.

## Gotchas

- **Don't repeat a rule or a fact that lives somewhere else.** Link to it. Two copies end up disagreeing.
- **Everything here is public.** No personal emails, phone numbers, passwords or reasons a member left.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. |
| 1.1 | 2026-12-31 | The second look at a guide is a reminder, not a block. |
