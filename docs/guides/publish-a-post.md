---
title: Publish an article or recap
ask: Write up Jane's talk from Wednesday
who: anyone
covers:
- src/content/posts
- src/data/panels.json
version: 1.1
checked: 2026-12-31
---
# Publish an article or recap

Articles, presentation recaps and member spotlights are in the Resource center. Each one is a file in `src/content/posts/`.

## Before you start

- The question a local would ask that this answers. See [Who the site is for](../reference/who-its-for.md).
- What was said or sent: notes, a transcript or the member's own draft
- Who it's from (a current member)
- The date

## Steps

1. Create `src/content/posts/short-title-with-dashes.md`:
   ```markdown
   ---
   title: Post title in sentence case
   slug: short-title-with-dashes
   category: home-services
   author: jane-doe
   date: 2027-01-13
   order: 4
   sample: false
   recap: true
   excerpt: One or two sentences for cards and search results.
   ---
   The article, in markdown.
   ```
   - `category` is a `slug` from `src/data/categories.json`. `author` is a member's `slug`.
   - `recap: true` is for a presentation. `type: spotlight` is for a member spotlight. Leave both out for an article.
   - Lower `order` numbers are listed first.
   - Links that start with `/` go to pages on this site.
2. Write it in a friendly, local, non-salesy voice, using only what the member said or supplied.
3. **For taxes, law, money or health,** add a `note:` line saying it's general information and to talk with a professional. Check each rule and number on an official page. End with a `## Sources` section that lists those pages and the date you checked.
4. Ask the member to read the preview before an admin publishes it.

**With a video:** this needs an admin, because videos aren't stored in this repository. An admin uploads the file to the video storage, and the post plays it from there. To also give it a page under `/panels/`, add it to `src/data/panels.json` after the post has its video.

## Check

- The post is in the Resource center and on its author's page.
- Every quote matches the notes or recording word for word.

## Gotchas

- **Any dollar sign stops the build,** in articles too. Write around the amount.
- **Don't change a quote** to make it read better. Shorten around it or leave it out.
- **Leave out private details a speaker shared,** such as a client's name or situation someone could recognize.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from the site-maintenance skill. |
| 1.1 | 2026-12-31 | Start from the question a local would ask. |
