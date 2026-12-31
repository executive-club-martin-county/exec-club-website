---
title: Update events
ask: Add the Tuesday social on February 9
who: anyone
covers:
- src/data/events.json
- src/lib/events.mjs
version: 1.1
checked: 2026-12-31
---
# Update events

The Events page (`/events/`) shows the list in `src/data/events.json`, top to bottom.

## Before you start

You need the event's name, day and time from the club. If the day isn't settled, leave the event out until it is.

## Steps

Copy an entry in `events` and change it:

| Field | What it is |
|---|---|
| `title` | The event's name, as the club gives it |
| `time` | A range, such as `5:30 to 7:30 PM` |
| `date` | `YYYY-MM-DD`, for a one-day event |
| `weekly` | A day name, such as `Wednesday`, for a standing event. Use this or `date`, not both. |
| `place` | Optional: the place's name only |

## Check

- The event shows on `/events/` with the right weekday. If the weekday surprises the person, the date is wrong.

## Gotchas

- **Don't guess a date, or add a price, speaker or street address.** Post what the club gave you.
- **Past events disappear by themselves** the day after, so you don't have to clean them up for the page.
- **Changing the weekly breakfast is a bigger job.** See [Update club facts](update-club-facts.md).

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from the site-maintenance skill. |
| 1.1 | 2026-12-31 | The Events page moved to `/events/`. |
