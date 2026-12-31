---
title: How the site works
version: 1.3
checked: 2026-12-31
---
# How the site works

For an AI or a developer who needs more than a guide gives. Everyday requests don't need this page.

Facts live in data files. A small script turns them into pages. Cloudflare publishes the pages whenever `main` changes.

## Where things are

```
AGENTS.md            the rules and the list of guides, for every AI
docs/                start here, guides, gotchas, reference
src/data/            club, members, open professions, events, presenters, categories, panels, site settings
src/content/         posts/ and members/: the words on articles and member pages
src/templates/       page layouts
src/assets/          styles, the page script, fonts and images
src/static/          address forwards and security headers
src/build.mjs        makes the site and checks it
src/member.mjs       adds and removes members
src/docs.mjs         checks the guides and updates their lists
src/live-check.mjs   tests the real web address
functions/           the form handler, the one live part
migrations/          the form database table
site/                the finished site (made by the build, never edited)
```

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Everything a change must pass: the build, the tests and the guides |
| `npm run build` | Builds the site into `site/` |
| `npm run member` | Adds, removes or lists members |
| `npm run docs` | Updates the lists of guides |
| `npm run live-check` | Tests the club's real web address from the outside. Read-only. |
| `npm run serve` | Shows the built site at http://127.0.0.1:8080. Needs Python 3. |
| `npm run test` | The tests alone |

You need Node 18 or newer and nothing else. GitHub runs `npm run check` on every pull request and won't merge one until it passes.

That rule is in the repository's **Settings** → **Rules**, and it looks for a job named `check`. If you rename the job in `.github/workflows/check.yml`, change the rule too, or nothing can be merged.

A second setting, in **Settings** → **Branches**, sends every change to `main` through a pull request and lets only admins merge it.

## What stops the build

- a page's search setting doesn't match `src/data/site.json`
- unfinished text such as `[to be supplied]` reaches a page
- an internal link or `#anchor` is broken
- an image is loaded from another site
- a dollar amount, an email address or a phone number appears in page text
- a post, schedule row or FAQ points to something that doesn't exist or is malformed

## Deploy to Cloudflare Pages

Publishing is an admin decision. Nothing in this repository publishes on its own.

- **From this repository (how the site runs):** Cloudflare Pages is connected to the repository, with build command `npm run build` and output directory `site`. Every pull request gets its own preview link, and merging to `main` publishes.
- **Direct upload (no Git):** run the build, then upload the `site/` folder in Cloudflare → Workers & Pages → Create → Pages → Upload assets.

`site/_headers` adds `X-Robots-Tag: noindex` to the `pages.dev` addresses, or to every response if the site is set to stay hidden. The build also writes `sitemap.xml` and `robots.txt`. `site/_redirects` sends the old site's links, such as `/our-members` and `/code-of-conduct`, to the new pages. It also forwards pages that were combined, and adds the short addresses `/network` and `/resources`. There's deliberately no `robots.txt` "Disallow", because crawlers have to fetch a page to see its noindex.

## Video

Don't store videos in this repository. Cloudflare Pages sends a file whole, and iPhones need video sent in pieces, so it may not play. The panel video is in Cloudflare R2 storage on Bridge Ninja's account for now; it should move to the club's own storage at handover.

## Stack and why

Plain static HTML, made by one small Node script with no dependencies.

- **Data in plain files.** Club facts, members, open professions, presenters and categories are JSON. Posts and member page copy are markdown. An AI or a careful person can edit them without touching the design.
- **No dependencies on purpose.** No `node_modules`, no framework upgrades to own, and nothing to patch. If the site ever outgrows this, the templates port to a site generator such as Eleventy almost line for line, and the data files stay as they are.
- **Fast and accessible.** One stylesheet and one small script, which handles the menu, directory filter, spotlight, seat checker, guest-date list, map-on-request, forms and the pen stroke on the home page menu. Every page reads fine without JavaScript.
- **External requests:** none on load, except on the panel pages, where the video comes from Cloudflare R2. The two fonts (Newsreader for headlines, Atkinson Hyperlegible Next for everything else, both under the SIL Open Font License) are stored in `src/assets/fonts/`. Google Maps loads only when a visitor taps "Show the map."

## Look

Deep navy and champagne gold on warm ivory, with serif headlines. The club's marlin logo is unchanged; only the empty margin around it was trimmed.

The look is called "first light", because the club meets early:

- **Home page hero:** a sunrise over the water, drawn in CSS with no photos. The marlin in front of the sun is cut from the club's own logo file. The sun rises once when the page loads, and stays still for visitors who ask for reduced motion.
- **Seating chart:** one ruled cell per profession, with open seats in gold.
- **Breakfast menu:** how a Wednesday works, set as a printed menu card. One pen stroke crosses out "fines and penalties".
- **Inner pages:** each page header is a navy sky with the sun just showing at the edge.
- **Closing band:** the home page ends on a solid gold band.

Small capitals are used only for real labels: the logo lockup, table headers, footer columns and the two hero credits.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from README.md. |
| 1.1 | 2026-12-31 | GitHub now requires the check. |
| 1.2 | 2026-12-31 | Where the admin-only setting is. |
| 1.3 | 2026-12-31 | Forwards for the combined pages. |
