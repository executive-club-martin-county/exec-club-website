---
title: Remove a member
ask: Take Jane Doe off the member list
who: admin
covers:
- src/member.mjs
- src/data/open-professions.json
version: 1.0
checked: 2026-12-30
---
# Remove a member

One command takes them off the list, deletes their page and photo, opens their seat, and sends their old page address to the member list.

## Before you start

- A club admin has to ask for this.
- **Never write why they left.** This repository is public. Keep the reason out of files, branch names, commit messages, pull requests and issues, even if the person told you. "Updated the member list" is enough.

## Steps

1. Run `npm run member -- list` to get the exact name.
2. Remove them. `--seat` is the name to show for the open seat; without it, their own category is used.
   ```
   npm run member -- remove "Jane Doe" --seat "Florist"
   ```
3. If they wrote articles, the command stops and changes nothing. Ask the admin which they want, then add one of these:
   - `--articles remove` takes the articles down. If one is a panel page, its video and the other speakers come down too, so moving it is usually better.
   - `--articles another-member-slug` keeps them under that member's name.
4. Name the branch and pull request neutrally, such as `member-list-update` and "Updated the member list."

## Check

- They're gone from the directory and the home page.
- Their seat shows as open on the Membership page. The home page has room for only a few open seats, so it may not be there.
- Search the change for their name. It should appear only in lines being deleted and in one line of `src/static/_redirects`.

Then remind the admin about the things this repository can't change, if they apply:

- Website access: [Give or remove access](manage-access.md)
- Form emails: [Forms and who gets the emails](forms.md)
- The club's Facebook and LinkedIn pages, email lists and group chats

## Gotchas

- **Their old page may still open for a while.** Cloudflare can keep a deleted page for up to a week. The command adds a forward to the member list, so don't delete that line. The next time someone runs the command after 30 days, it clears the line.
- **Don't delete them by hand.** The command changes five things together.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from MEMBERS.md. |
