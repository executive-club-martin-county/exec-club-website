---
title: Update a member
ask: Jane's new website is doeflorist.com, and here's a new photo
who: anyone
covers:
- src/data/members.json
- src/content/members
version: 1.0
checked: 2026-12-30
---
# Update a member

Names, businesses and links are in `src/data/members.json`. The words on a member's page are in `src/content/members/`, one file per member.

## Before you start

The change should come from the member, or from someone passing on what the member asked for.

## Steps

**To change a detail,** edit the member's entry in `src/data/members.json`:

| Field | What it is |
|---|---|
| `name`, `business`, `town` | as the member gives them |
| `category` | their profession, in sentence case |
| `searchAs` | optional: the profession in the words people type into Google, such as `Chiropractor`. Used only in the page title. |
| `title` | job title, or `null` |
| `website`, `websiteLabel` | full address and a short label, or `null` for both |
| `websiteNote` | optional note under the link |
| `keywords` | optional search words, never shown |
| `goesBy` | optional everyday first name for buttons, such as `Chuck` |
| `photo` | `img/members/jane-doe.jpg`, stored in `src/assets/img/members/` |

**To change a photo,** save it as a square `.jpg`, 400 by 400 pixels or a little larger, over the old file or under the same naming style.

**To change the words on their page,** edit or create `src/content/members/jane-doe.md`:

```markdown
---
sample: false
source: Sent by Jane, January 5, 2027
tagline: Her one-line tagline
promotion: Her current offer
bio: One short paragraph about her
services:
- First service
- Second service
faq:
- A question clients ask? | Her answer
---
Two or three short paragraphs about the business.
```

- Leave a field empty to hide its section.
- `source` says where the words came from. The build stops without it.
- `sample: true` keeps the page copy off the site.

## Check

- Open the member's page on a phone.
- Click their website link.

## Gotchas

- **Use only what they gave you, or facts on their own website.** Don't add awards, years in business or reviews to fill space.
- **Check a person's real title.** Someone who works at a law firm may not be an attorney.
- **Changing `slug` changes their page address** and breaks links people have shared. Leave it alone.
- **Changing `category` doesn't touch the open seats.** If their old profession should open up, or the new one should close, edit `src/data/open-professions.json` too.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from the site-maintenance skill; added `searchAs`. |
