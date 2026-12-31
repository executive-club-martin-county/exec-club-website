---
title: Update club facts
ask: We elected new officers, or breakfast moved to 8:00
who: admin
covers:
- src/data/club.json
- src/data/open-professions.json
version: 1.1
checked: 2026-12-31
---
# Update club facts

Club facts are in `src/data/club.json`: officers, meeting time and place, mailing address, mission, how referrals work, code of conduct, guest visits and the steps to join. Open professions are in `src/data/open-professions.json`.

## Before you start

These facts come from the club's leadership, so a club admin has to ask.

## Steps

**New officers:** in `src/data/club.json`, under `leadership` → `roles`, put each person's name in `name`. A name left in `[square brackets]` stays hidden.

**An open profession:** add or remove a row in `src/data/open-professions.json`. `"featured": true` shows it first on the home page. When a member joins or leaves, use their guide instead; it does this for you.

**A new breakfast time:**

1. Change `meeting` → `time` in `src/data/club.json`.
2. Change the weekly breakfast's `time` in `src/data/events.json`, which also has the ending time.
3. Search `src/content/posts` for the old time and change it there too, drafts included.
4. If it starts later, such as "in January," write "Merge on or after" and the date in the pull request. Changes go live as soon as they're merged.

**A new place:** change everything under `meeting` in `src/data/club.json`, including both map links. Then search `src/content/posts` for the old name.

**A new breakfast day is a bigger job.** "Wednesday" is written into the wording of several pages, the guest form and the date code. Search the whole `src` folder and `functions` for `Wednesday` and list every place in the pull request, so the admin can see what changed.

## Check

- Search `src` for the old fact. It shouldn't be left anywhere a visitor can see.
- Open the home, About, Visit and Membership pages.

## Gotchas

- **The build catches a breakfast time that doesn't match, but no other fact.** Two pages can disagree about anything else and still pass, so do the search.
- **Officers change every January.** See [Regular upkeep](regular-upkeep.md).

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. Lists every place the breakfast time is stored. |
| 1.1 | 2026-12-31 | Added how referrals work, and the About page to the check. |
