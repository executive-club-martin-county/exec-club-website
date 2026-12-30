# Add or remove a member

**Version:** 1.0
**Last updated:** 2026-12-30

For anyone the club trusts to keep the member list current. You ask, the AI does the work, and a club admin approves it. Nothing on the live site changes until then.

**Before you start:** open this website's repository in Claude Code or Codex. (First time? See "Add a volunteer" in `ONBOARDING.md`.)

## Remove a member

1. **Get the OK.** Only a club admin can ask for this.
2. **Tell the AI:** "Remove Jane Doe from the member list."
3. **Check the preview link** it gives you. Jane should be gone, and her seat should show as open on the home page.
4. **A club admin approves and merges** the pull request. The site updates in a few minutes.

**Never say why.** This repository is public. Don't put the reason in a file, a commit message or a pull request. "Updated the member list" is enough.

**Then check these, if they apply:**
- Website access: take them off **Collaborators** in GitHub.
- Form emails: take them off `NOTIFY_TO` in Cloudflare (see "Forms" in `ONBOARDING.md`).
- The club's Facebook and LinkedIn pages, email lists and group chats.

## Add a member

1. **Collect these.** The first four are required.
   - Name, as they want it shown
   - Business name
   - Profession (one member per profession)
   - Town
   - Website
   - Job title
   - A square photo of them
   - Two or three sentences about the business, and a short list of services
2. **Tell the AI:** "Add a new member," then paste what you collected and attach the photo.
3. **Check the preview link.** Look at their page on a phone, and check that their seat no longer shows as open.
4. **Send the preview to the new member** and fix anything they want changed.
5. **A club admin approves and merges** the pull request.

Leave out personal phone numbers, emails, home addresses and prices. People reach members through the form on their page.

## Change a member's details

Tell the AI what's different, such as "Jane Doe's new website is doeflorist.com" or "Use this photo for Jane Doe." Then check the preview, and an admin approves it.

## Undo a mistake

Open the merged pull request in GitHub and click **Revert**. Then approve and merge that.

## For the AI

Use the commands. They update the list, the page, the photo and the open seat together, then run the build checks.

```
npm run member -- list
npm run member -- remove "Jane Doe" --seat "Florist"
npm run member -- add --name "Jane Doe" --business "Doe Florist" --category "Florist" --group community-family --town Stuart --website https://doeflorist.com --title "Owner" --keywords "flowers, weddings" --photo ~/Downloads/jane.jpg
```

- `--seat` is the name to show for the open seat. Without it, the member's own category is used.
- `--fills "Party planning / wedding planner"` closes a seat listed under a different name than the member's category.
- If the removed member wrote articles, the command stops and asks. An admin decides whether they come down.

---

| Version | Date | Type | Change |
|---|---|---|---|
| 1.0 | 2026-12-30 | Major | Created. |
