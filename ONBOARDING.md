# Onboarding: running the club website with volunteers and AI

**Version:** 1.4
**Last updated:** 2026-12-30

For the club's website admins. It covers who owns what, how to add a volunteer, and how a change gets from a request to the live site. The AI instructions live in `AGENTS.md` and `.agents/skills/site-maintenance/SKILL.md`; this guide doesn't repeat them.

## Who owns what

| Thing | Owner |
|---|---|
| GitHub organization and this repository | The club's `executive-club-martin-county` organization. Bridge Ninja holds it until handover, when club admins become owners. |
| Cloudflare account (hosting, previews, form delivery) | The club's own account. Bridge Ninja holds it until handover, when club admins take over. |
| Domain (executiveclubmartincounty.com) | The club. [Registrar and login holder — to confirm] |
| Admin 1 | [Name — to be named by leadership] |
| Admin 2 | [Name — to be named by leadership] |
| Maintenance owner (keeps this guide current, onboards volunteers) | [Name — to be named by leadership] |

Two admins, so the site never depends on one person. Hand over the admin role in writing when officers change.

## Add a volunteer

1. The volunteer creates a free GitHub account and sends you their username.
2. In GitHub, open the repository → **Settings** → **Collaborators** → **Add people**, and give them **Write** access.
3. The volunteer needs one of these to make edits:
   - **ChatGPT Plus or higher**, using Codex, or
   - **Claude Pro or higher**, using Claude Code.

   Plain ChatGPT or Claude chat can read the repository but can't change it. (Plan names as of December 2026; they can change.)
4. Send them the request recipe below.

To remove a volunteer, delete them from **Collaborators**. Their past changes stay in the history.

## Add or remove a club member

Follow `MEMBERS.md`. It's one page.

## How a change happens

1. **The volunteer asks.** In Codex or Claude Code, with this repository open, they say what they want in plain words, for example: "Add Jane Doe, Doe Florist, florist in Stuart, website doeflorist.com."
2. **The AI does the edit.** It follows `AGENTS.md`, changes the data file on a new branch, runs the build check and opens a pull request.
3. **Cloudflare makes a preview.** A preview link appears on the pull request within a few minutes. Nothing on the live site has changed yet.
4. **An admin approves.** Open the preview link, check the change on a phone, then approve and merge the pull request in GitHub.
5. **It goes live.** Cloudflare publishes the merged change to the live site, usually within a few minutes.

**To undo** a change after it's live, open the merged pull request in GitHub and click **Revert**, then approve and merge the revert like any other change.

## Approvals

Nothing reaches `main` except through a pull request, and that rule applies to admins too. On GitHub's free plan, rules like this can be enforced only on a public repository. This site holds only public content and no secrets, so the repository is public. A private repository needs a paid GitHub plan, or the approval step becomes a habit rather than a rule.

Once volunteers have their own GitHub accounts, also require **one approving review** (repository **Settings** → **Branches** → the `main` rule), so a second person signs off on every change.

## Forms

The member inquiry, guest visit and contact forms all post to `/api/inquiry`. Each entry is saved first, then emailed, so an email that fails or lands in spam never loses a lead.

**Read the entries:** in the club's Cloudflare account, open **Storage & databases** → **D1** → `exec-club-inquiries` → table `inquiries`. The `notify_status` column says what happened to the email: `sent` means it went out, `held` means the hourly limit was reached (30 emails in all, 5 from one visitor), and `failed_...` means the email service refused it. Every email also says how many recent entries were saved without one.

**Change who gets the emails:** in the club's Cloudflare account, open **Workers & Pages** → the site → **Settings** → **Variables**, and edit `NOTIFY_TO` for Production (separate addresses with commas). Then open **Deployments** and choose **Retry deployment** on the latest one, so the change takes effect. No code changes.

| Setting | What it is |
|---|---|
| `INQUIRIES_DB` | The database. Previews use a separate one, `exec-club-inquiries-preview`, so tests never mix with real leads. |
| `NOTIFY_TO` | Who gets the emails |
| `NOTIFY_FROM` | The sending address. It must be on a domain verified with the email service. |
| `RESEND_API_KEY` | Secret key for the email service. Bridge Ninja's until the club has its own email. |

**When the club gets its own email:** verify the club's domain with an email service, then replace `NOTIFY_FROM` and `RESEND_API_KEY`. Nothing else changes.

---

| Version | Date | Type | Change |
|---|---|---|---|
| 1.0 | 2026-12-01 | Major | Created: ownership, adding volunteers, the request-to-live flow, approvals and forms. |
| 1.1 | 2026-12-01 | Minor | Recorded the preview setup: Bridge Ninja hosts it until handover, the repository is public, and `main` requires a pull request. |
| 1.2 | 2026-12-30 | Minor | Forms are live: where entries are saved, who gets the emails and how to change it. |
| 1.3 | 2026-12-30 | Minor | The club's own GitHub organization and Cloudflare account are set up; Bridge Ninja holds them until handover. |
| 1.4 | 2026-12-30 | Minor | Added the pointer to `MEMBERS.md`. |
