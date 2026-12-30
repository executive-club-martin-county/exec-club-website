// Website forms: save every entry, then email the people on the notify list.
//
// Order matters. The entry is written to the database first, so a lead is never
// lost because an email failed or landed in spam.
//
// Cloudflare Pages settings (never in this repository):
//   INQUIRIES_DB    D1 database binding. Table: migrations/0001_inquiries.sql
//   NOTIFY_TO       who gets the email, separated by commas
//   NOTIFY_FROM     sender, e.g. Executive Club website <name@verified-domain>
//   RESEND_API_KEY  secret, sending access only
//
// Without the last three, entries are still saved and marked "not_configured".

export const HEADERS = {
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

const MAX_BODY = 20000;
const HOUR = 3600000;
const MAX_EMAILS_PER_HOUR = 30;
const MAX_EMAILS_PER_VISITOR = 5;
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;

// name: [label, longest allowed, required]
export const FORMS = {
  member: {
    name: ['Name', 120, true], email: ['Email', 254, true], phone: ['Phone', 40, false],
    message: ['Message', 5000, true], referred_by: ['Referred by', 200, false], member: ['For member', 200, true],
  },
  guest: {
    name: ['Name', 120, true], email: ['Email', 254, true], business: ['Business', 200, true],
    profession: ['Profession', 200, true], preferred_wednesday: ['Preferred Wednesday', 60, false],
    invited_by: ['Invited by', 200, false], message: ['Message', 5000, false],
  },
  contact: {
    name: ['Name', 120, true], email: ['Email', 254, true], topic: ['Topic', 120, false], message: ['Message', 5000, true],
  },
};

const oneLine = (s) => s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
const manyLines = (s) => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim();

/** Checks one submission. Returns { entry } or { error }. */
export function validate(raw) {
  const form = String(raw.form || '');
  if (!Object.hasOwn(FORMS, form)) return { error: 'This form is not set up correctly.' };
  const fields = {};
  for (const [key, [label, max, required]] of Object.entries(FORMS[form])) {
    const given = typeof raw[key] === 'string' ? raw[key] : '';
    const value = key === 'message' ? manyLines(given) : oneLine(given);
    if (required && !value) return { error: `Please fill in: ${label}.` };
    if (value.length > max) return { error: `${label} is too long.` };
    fields[key] = value;
  }
  if (!EMAIL.test(fields.email)) return { error: 'Please check your email address.' };
  return { entry: { form, fields, spam: !!(typeof raw.company_url === 'string' && raw.company_url.trim()) } };
}

export function recipients(value) {
  return [...new Set(String(value || '').split(',').map((s) => s.trim()).filter((s) => EMAIL.test(s)))];
}

export function buildEmail(entry, id, receivedAt, waiting = 0) {
  const { form, fields } = entry;
  // Every subject starts with "New contact from", so one mail rule can keep real inquiries in the inbox.
  const subject = {
    member: `New contact from ${fields.name}: inquiry for ${fields.member}`,
    guest: `New contact from ${fields.name}: guest visit`,
    contact: `New contact from ${fields.name}: website message`,
  }[form];
  const lines = Object.entries(FORMS[form])
    .filter(([key]) => key !== 'message' && fields[key])
    .map(([key, [label]]) => `${label}: ${fields[key]}`);
  if (fields.message) lines.push('', 'Message:', fields.message);
  lines.push('', '--', 'Reply to this email to answer them directly.', `Sent from the club website. Saved as entry ${id}, ${receivedAt}.`);
  if (waiting) lines.push(`Also: ${waiting} other ${waiting === 1 ? 'entry was' : 'entries were'} saved in the last 7 days without an email going out. Check the database.`);
  return { subject: subject.slice(0, 200), text: lines.join('\n') };
}

async function save(db, row) {
  await db.prepare(
    'INSERT INTO inquiries (id, received_at, form, name, email, phone, member, message, details, notify_status, client) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(row.id, row.receivedAt, row.form, row.name, row.email, row.phone, row.member, row.message, row.details, row.status, row.client).run();
}

const ago = (now, ms) => new Date(now.getTime() - ms).toISOString();
const ATTEMPTED = "(notify_status IN ('sending', 'sent') OR notify_status LIKE 'failed%')";

/**
 * Claims one email slot. It is a single statement, so two entries arriving together can't both take the last slot.
 * One visitor can use only a few slots, so nobody can use up the hour for everyone else.
 */
async function claimSlot(db, id, client, now) {
  const since = ago(now, HOUR);
  const result = await db.prepare(
    `UPDATE inquiries SET notify_status = 'sending' WHERE id = ?
      AND (SELECT COUNT(*) FROM inquiries WHERE received_at > ? AND ${ATTEMPTED}) < ?
      AND (SELECT COUNT(*) FROM inquiries WHERE received_at > ? AND ${ATTEMPTED} AND client = ?) < ?`,
  ).bind(id, since, MAX_EMAILS_PER_HOUR, since, client, MAX_EMAILS_PER_VISITOR).run();
  return result.meta.changes === 1;
}

/** Entries from the last week that were saved but never emailed. The next email mentions them. */
async function countWaiting(db, now) {
  const row = await db.prepare(
    "SELECT COUNT(*) AS n FROM inquiries WHERE received_at > ? AND (notify_status IN ('held', 'not_configured') OR notify_status LIKE 'failed%')",
  ).bind(ago(now, 7 * 24 * HOUR)).first();
  return Number(row && row.n) || 0;
}

/** One home or office usually holds a whole IPv6 /64, so those addresses count as one visitor. */
export function network(address) {
  const a = String(address || '').trim().toLowerCase().split('%')[0];
  const v4 = a.match(/^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4) return v4[1];
  if (!a.includes(':')) return a;
  const [head, tail] = a.split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const middle = tail === undefined ? [] : Array(Math.max(0, 8 - start.length - end.length)).fill('0');
  return [...start, ...middle, ...end].slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

/** A short fingerprint of the visitor's address, used only for the hourly limit and erased after it. */
async function fingerprint(address) {
  const from = network(address);
  if (!from) return '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`exec-club-form:${from}`));
  return [...new Uint8Array(digest)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Used only while the database is unreachable, when slots can't be counted there.
let withoutDb = [];
function claimWithoutDb(client, now) {
  withoutDb = withoutDb.filter((e) => e.at > now.getTime() - HOUR);
  if (withoutDb.length >= MAX_EMAILS_PER_HOUR || withoutDb.filter((e) => e.client === client).length >= MAX_EMAILS_PER_VISITOR) return false;
  withoutDb.push({ at: now.getTime(), client });
  return true;
}

const emailReady = (env) => !!(recipients(env.NOTIFY_TO).length && env.NOTIFY_FROM && env.RESEND_API_KEY);

/** Sends one email to everyone on the list. Returns the status stored with the entry. */
async function sendEmail(env, entry, id, receivedAt, waiting, fetcher) {
  const { subject, text } = buildEmail(entry, id, receivedAt, waiting);
  try {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': id },
      body: JSON.stringify({ from: env.NOTIFY_FROM, to: recipients(env.NOTIFY_TO), reply_to: entry.fields.email, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? 'sent' : `failed_${res.status}`;
  } catch {
    return 'failed_network';
  }
}

/** Saves, then notifies. ok is true only when the entry is saved or the email went out. */
export async function handle(raw, env, { fetcher = fetch, now = new Date(), id = crypto.randomUUID(), address = '' } = {}) {
  const { entry, error } = validate(raw);
  if (error) return { status: 400, ok: false, error };
  const receivedAt = now.toISOString();
  const { name, email, phone = '', member = '', message = '', ...rest } = entry.fields;
  const db = env.INQUIRIES_DB;
  const client = await fingerprint(address);

  let saved = false;
  if (db) {
    try {
      await save(db, { id, receivedAt, form: entry.form, name, email, phone, member, message, details: JSON.stringify(rest), status: entry.spam ? 'spam' : 'pending', client });
      saved = true;
    } catch (e) {
      console.error('inquiry not saved', id, e && e.message);
    }
  }

  let notifyStatus = 'spam';
  if (!entry.spam) {
    if (!emailReady(env)) notifyStatus = 'not_configured';
    else {
      let claimed; let waiting = 0;
      try {
        claimed = saved ? await claimSlot(db, id, client, now) : claimWithoutDb(client, now);
        if (saved && claimed) waiting = await countWaiting(db, now);
      } catch (e) {
        console.error('email limit not checked', id, e && e.message);
        claimed ??= claimWithoutDb(client, now);
      }
      notifyStatus = claimed ? await sendEmail(env, entry, id, receivedAt, waiting, fetcher) : 'held';
    }
    if (notifyStatus !== 'sent') console.error('inquiry email', id, notifyStatus);
  }

  if (saved) {
    try {
      await db.prepare('UPDATE inquiries SET notify_status = ? WHERE id = ?').bind(notifyStatus, id).run();
      await db.prepare("UPDATE inquiries SET client = '' WHERE client <> '' AND received_at <= ?").bind(ago(now, HOUR)).run();
    } catch (e) {
      console.error('email status not saved', id, e && e.message);
    }
  }

  const ok = saved || notifyStatus === 'sent' || entry.spam;
  return ok ? { status: 200, ok: true, saved, notifyStatus } : { status: 503, ok: false, error: 'Something went wrong and your message was not sent. Please try again in a few minutes.' };
}

/** Reads at most MAX_BODY bytes, whatever size the sender claims. Returns null when there is more. */
async function readBody(request) {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const body = new Uint8Array(size); let at = 0;
  for (const c of chunks) { body.set(c, at); at += c.byteLength; }
  return body;
}

/** Reads the request, refuses other sites, and answers with JSON or a small page when JavaScript is off. */
export async function serve(request, env, deps = {}) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const reply = (status, ok, message) => {
    if (wantsJson) return new Response(JSON.stringify({ ok, message }), { status, headers: { ...HEADERS, 'content-type': 'application/json; charset=utf-8' } });
    const safe = message.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${ok ? 'Message received' : 'Message not sent'}</title></head><body style="font:1.1rem/1.6 Georgia,serif;max-width:34rem;margin:4rem auto;padding:0 1.25rem;color:#12263f"><h1>${ok ? 'Thank you' : 'That did not go through'}</h1><p>${safe}</p><p><a href="/">Back to the home page</a></p></body></html>`,
      { status, headers: { ...HEADERS, 'content-type': 'text/html; charset=utf-8' } },
    );
  };

  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, false, 'Please use the form on the club website.');

  let raw;
  try {
    const body = await readBody(request);
    if (!body) return reply(413, false, 'That message is too long.');
    raw = Object.fromEntries(await new Response(body, { headers: { 'content-type': request.headers.get('content-type') || '' } }).formData());
  } catch {
    return reply(400, false, 'The form could not be read. Please try again.');
  }
  const result = await handle(raw, env, { address: request.headers.get('cf-connecting-ip') || '', ...deps });
  return reply(result.status, result.ok, result.ok ? 'Your message was received.' : result.error);
}
