---
title: Update club facts
ask: We elected new officers, or breakfast moved to 8:00
who: admin
covers:
- src/data/club.json
- src/data/open-professions.json
- src/assets/js/site.js
version: 1.0
checked: 2026-12-30
---
# Update club facts

Club facts are in `src/data/club.json`: officers, meeting time and place, mailing address, mission, code of conduct, guest visits and the steps to join. Open professions are in `src/data/open-professions.json`.

## Before you start

These facts come from the club's leadership, so a club admin has to ask.

## Steps

**New officers:** in `src/data/club.json`, under `leadership` → `roles`, put each person's name in `name`. A name left in `[square brackets]` stays hidden.

**An open profession:** add or remove a row in `src/data/open-professions.json`. `"featured": true` shows it first on the home page. When a member joins or leaves, use their guide instead; it does this for you.

**A new breakfast time.** The time is in more than one place. Change all of them:

1. `meeting` → `time` in `src/data/club.json`
2. the weekly breakfast's `time` in `src/data/events.json`
3. the `7 * 60 + 30` in `src/assets/js/site.js` (minutes after midnight), which moves the home page to next week's date once breakfast starts
4. any article that mentions it: search `src/content/posts` for the old time

**A new place:** change everything under `meeting` in `src/data/club.json`, including both map links. Then search `src/content/posts` for the old name.

**A new breakfast day is a bigger job.** "Wednesday" is written into the home page headline, the guest form and the date code. Search the whole `src` folder and `functions` for `Wednesday` and list every place in the pull request, so the admin can see what changed.

## Check

- Search `src` for the old fact. It shouldn't be left anywhere a visitor can see.
- Open the home, Visit and Membership pages.

## Gotchas

- **The build can't tell when a fact is out of date.** Two pages can disagree and every check still passes, so do the search.
- **Officers change every January.** See [Regular upkeep](regular-upkeep.md).

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. Lists every place the breakfast time is stored. |
