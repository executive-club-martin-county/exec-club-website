---
title: Change a page or the design
ask: Add a sponsors page, or make the buttons blue
who: admin
covers:
- src/templates/pages.mjs
- src/templates/layout.mjs
- src/templates/components.mjs
- src/assets/css/site.css
version: 1.2
checked: 2026-12-31
---
# Change a page or the design

Most requests are facts or words, and have their own guide. Use this one for page wording that isn't in a data file, a new page or section, or how the site looks.

## Before you start

- A club admin has to ask, because these changes affect every page or the club's image.
- Read "Look" in [How the site works](../reference/how-the-site-works.md) and [Decisions](../reference/decisions.md).

## Steps

1. Say back what will change, which pages it touches, and who it's for. See [Who the site is for](../reference/who-its-for.md). If it works against that page, say so and suggest a better place. Get a yes before you edit.
2. Page wording and layout are in `src/templates/pages.mjs`. Shared pieces, such as cards and forms, are in `src/templates/components.mjs`. The header, footer and search tags are in `src/templates/layout.mjs`. Styles are in `src/assets/css/site.css`.
3. Reuse the colors, type and components that are already there. Don't add a library, a font or anything loaded from another website.
4. For a new page, also add it to the page list in `src/build.mjs`. Add it to the menu only if the admin asks.
5. Keep facts in the data files, not in the template. Say each fact on the one page that needs it, and link there from the others.

## Check

- Look at the changed pages at phone width and on a computer.
- Move through them with the Tab key. You should always see where you are.
- Put a before and after picture in the pull request if you can.

## Gotchas

- **The home page headline is also in a picture.** `src/assets/img/share.jpg` (1200 by 630) shows when someone shares the link. If the headline changes, remake the picture and update `shareImageAlt` in `src/data/club.json`.
- **Keep the marlin logo as it is.** Don't redraw, recolor or crop it.
- **After publishing, you may see the old look for up to an hour.** Browsers keep style files that long. Reload before you decide something is broken.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Created. |
| 1.1 | 2026-12-31 | Step 1 asks who the change is for. |
| 1.2 | 2026-12-31 | Say each fact once. |
