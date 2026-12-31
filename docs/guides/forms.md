---
title: Forms and who gets the emails
ask: Who gets the website inquiries? Add Tom to them
who: admin
covers:
- functions/api/inquiry.js
- functions/_lib/inquiry.js
- migrations/0001_inquiries.sql
version: 1.0
checked: 2026-12-30
---
# Forms and who gets the emails

The member inquiry, guest visit and contact forms save each entry in the club's Cloudflare database, then send an email. An email that fails or lands in spam never loses a lead.

## Before you start

You need access to the club's Cloudflare account. These settings aren't in this repository, so an AI can't change them from here. It can walk you through the steps.

## Steps

**Read the entries:** in Cloudflare, open **Storage & databases** → **D1** → `exec-club-inquiries` → table `inquiries`. The `notify_status` column says what happened to the email:

| Status | Meaning |
|---|---|
| `sent` | The email went out |
| `held` | The hourly limit was reached: 30 emails in all, 5 from one visitor |
| `failed_...` | The email service refused it |
| `not_configured` | An email setting is missing |
| `spam` | Caught by the spam trap, so no email was sent |

**Change who gets the emails:**

1. Open **Workers & Pages** → the site → **Settings** → **Variables**.
2. Edit `NOTIFY_TO` for Production. Separate addresses with commas.
3. Open **Deployments** and choose **Retry deployment** on the latest one.

**The settings:**

| Setting | What it is |
|---|---|
| `INQUIRIES_DB` | The database. Previews use their own, `exec-club-inquiries-preview`. |
| `NOTIFY_TO` | Who gets the emails |
| `NOTIFY_FROM` | The sending address, on a domain verified with the email service |
| `RESEND_API_KEY` | The email service's secret key |

**When the club gets its own email:** verify the club's domain with an email service, then replace `NOTIFY_FROM` and `RESEND_API_KEY`. No code changes.

## Check

- Tell the people on the list that a test is coming. Send one entry from the real site, and make sure each of them got it.

## Gotchas

- **A changed setting does nothing until you retry the deployment.**
- **A form sent from a preview can email real people,** even though it saves to the test database. Put "TEST" in the message.
- **Never put an address from `NOTIFY_TO`, a key or a visitor's entry in this repository.** It's public.

---

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-30 | Moved here from ONBOARDING.md. |
