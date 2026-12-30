# Executive Club of Martin County website: instructions for AI assistants

**Version:** 1.7
**Last updated:** 2026-12-30

This repository is the club's website. This file is the one set of instructions for every AI tool that edits it: Codex reads it directly, and Claude Code reads it through `CLAUDE.md`. Don't copy these rules anywhere else; point to this file.

## Before any edit

1. Open `.agents/skills/site-maintenance/SKILL.md` and follow it. Open it by that path even if your tool didn't list it as a skill.
2. Work on a new branch. Never commit to `main`.

To add or remove a member, follow `MEMBERS.md`. Never write why a member left, anywhere in this repository. It's public.

## How the site works

- Every fact lives in a data file: `src/data/*.json` for club facts, members, categories, open professions, presenters and events, and `src/content/` for member page copy and resource center posts (markdown).
- `node src/build.mjs` turns those files into the finished site in `site/`. It needs Node 18 or newer and nothing else.
- The look lives in `src/templates/` (page layouts) and `src/assets/css/site.css` (styles). Most requests are data changes; don't touch templates or styles unless asked.
- The pages are static, with no login. The forms are the one live part: `functions/api/inquiry.js` saves each entry in the club's Cloudflare database, then emails the people on the notify list. The list is a Cloudflare setting, never a file here. See "Forms" in `ONBOARDING.md`.

## Rules

1. **Facts come from the club or the member.** Never invent quotes, testimonials, results, dates, awards, rankings or bios. If something is missing, leave the field empty. The site hides what isn't there, and the build stops if a note like `[to be supplied]` reaches a page.
2. **No prices or dollar amounts anywhere.** Questions about cost get "Ask us about membership."
3. **Public business facts only.** No personal phone numbers, emails or home addresses on pages. People reach members through the inquiry forms.
4. **No secrets in the repository.** No passwords, API keys or tokens, not even in comments. The form-delivery key and the list of people who get form emails live in Cloudflare's settings.
5. **Drafts stay unpublished.** `sample: true` keeps a post or member copy off the site. Change it to `false` only when the member supplied or approved the copy, or it only restates facts from the member's own website. Say where it came from in `source`; the build stops without it.
6. **Keep the club's marlin logo as it is.** Don't redraw, recolor or crop into the mark.
7. **Leave `listedInSearch` in `src/data/site.json` alone.** It's on because the club approved it on December 30, 2026. Turning it off drops the club out of Google, so that's a decision for the club's leadership, not a routine edit.
8. **Don't publish.** A change goes live only when a club admin approves the pull request and merges it.

## Finish every change

1. Run `node src/build.mjs`. It must end with "Checks passed". Fix what it reports; never weaken a check to get a pass. To check the club's real web address from the outside, run `npm run live-check`. It only reads.
2. Commit with a plain-English message, push the branch and open a pull request that says what changed and why in a sentence or two.
3. Tell the volunteer the change is ready for review, give them the Cloudflare preview link from the pull request, and say that a club admin approves it before it goes live.

---

| Version | Date | Type | Change |
|---|---|---|---|
| 1.0 | 2026-12-01 | Major | Created for the AI-maintained setup: one instruction file for Codex and Claude Code, pointing to the site-maintenance skill. |
| 1.1 | 2026-12-12 | Minor | Noted that events live in the data files, with the other club facts. |
| 1.2 | 2026-12-30 | Minor | Forms now save entries and email the club. |
| 1.3 | 2026-12-30 | Minor | Empty fields and drafts are hidden instead of labeled; the search setting moved to `src/data/site.json`. |
| 1.4 | 2026-12-30 | Minor | Member copy may restate facts from the member's own website, with the source named. |
| 1.5 | 2026-12-30 | Minor | Pointed member changes to `MEMBERS.md`, and kept the reasons out of the public repository. |
| 1.6 | 2026-12-30 | Minor | Search listing is on, with the club's approval. |
| 1.7 | 2026-12-30 | Minor | Added `npm run live-check`. |
