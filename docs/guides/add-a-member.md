---
title: Add a member
ask: Add Jane Doe, a florist in Stuart
who: anyone
covers:
- src/member.mjs
- src/data/members.json
- src/data/categories.json
version: 1.0
checked: 2026-12-30
---
# Add a member

One command adds the member to the list, makes their page, and closes their open seat.

## Before you start

Collect these. The first four are required.

- Name, as they want it shown
- Business name
- Profession (the club has one member per profession)
- Town
- Website and job title
- A square photo they sent
- Two or three sentences about the business, and a short list of services

Leave out personal phone numbers, emails, home addresses and prices. People reach members through the form on their page.

## Steps

1. Run `npm run member -- list` and make sure nobody holds that profession.
2. Pick the `--group` from `src/data/categories.json`. Use a `slug` that isn't marked `blogOnly`.
3. Add them:
   ```
   npm run member -- add --name "Jane Doe" --business "Doe Florist" --category "Florist" --group community-family --town Stuart --website https://doeflorist.com --title "Owner" --keywords "flowers, weddings" --photo ~/Downloads/jane.jpg
   ```
4. If their seat is on the open list under another name, add `--fills "Party planning / wedding planner"` with that exact name from `src/data/open-professions.json`.
5. If they sent words about their business, add their page copy. See [Update a member](update-a-member.md).

## Check

- Their page opens at `/members/jane-doe/`, and their card is in the directory.
- Their profession no longer shows as open on the home page.
- Send the preview to the new member and fix what they want changed.

## Gotchas

- **The command says someone already holds the seat.** Stop and tell the person. Two members in one profession is the club's decision.
- **It says the seat "wasn't on the open professions list."** The list may use another name for it. Look, then use `--fills`.
- **No photo yet.** Leave it out. Their initials show instead. Never use a picture you found and assume it's them.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from MEMBERS.md. |
