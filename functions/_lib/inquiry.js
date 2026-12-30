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
const MAX_EMAILS_PER_HOUR = 30;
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

export function buildEmail(entry, id, receivedAt) {
  const { form, fields } = entry;
  const subject = {
    member: `Website inquiry for ${fields.member}, from ${fields.name}`,
    guest: `Guest visit request from ${fields.name}`,
    contact: `Website message from ${fields.name}`,
  }[form];
  const lines = Object.entries(FORMS[form])
    .filter(([key]) => key !== 'message' && fields[key])
    .map(([key, [label]]) => `${label}: ${fields[key]}`);
  if (fields.message) lines.push('', 'Message:', fields.message);
  lines.push('', '--', 'Reply to this email to answer them directly.', `Sent from the club website. Saved as entry ${id}, ${receivedAt}.`);
  return { subject: subject.slice(0, 200), text: lines.join('\n') };
}

async function save(db, row) {
  await db.prepare(
    'INSERT INTO inquiries (id, received_at, form, name, email, phone, member, message, details, notify_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(row.id, row.receivedAt, row.form, row.name, row.email, row.phone, row.member, row.message, row.details, row.status).run();
}

async function overHourlyCap(db, now) {
  const since = new Date(now.getTime() - 3600000).toISOString();
  const row = await db.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE notify_status = 'sent' AND received_at > ?").bind(since).first();
  return Number(row && row.n) >= MAX_EMAILS_PER_HOUR;
}

/** Sends one email to everyone on the list. Returns the status stored with the entry. */
async function notify(env, entry, id, receivedAt, fetcher) {
  const to = recipients(env.NOTIFY_TO);
  if (!to.length || !env.NOTIFY_FROM || !env.RESEND_API_KEY) return 'not_configured';
  const { subject, text } = buildEmail(entry, id, receivedAt);
  try {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': id },
      body: JSON.stringify({ from: env.NOTIFY_FROM, to, reply_to: entry.fields.email, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? 'sent' : `failed_${res.status}`;
  } catch {
    return 'failed_network';
  }
}

/** Saves, then notifies. ok is true only when the entry is saved or the email went out. */
export async function handle(raw, env, { fetcher = fetch, now = new Date(), id = crypto.randomUUID() } = {}) {
  const { entry, error } = validate(raw);
  if (error) return { status: 400, ok: false, error };
  const receivedAt = now.toISOString();
  const { name, email, phone = '', member = '', message = '', ...rest } = entry.fields;
  const db = env.INQUIRIES_DB;

  let saved = false;
  let notifyStatus = entry.spam ? 'spam' : 'pending';
  if (db) {
    try {
      await save(db, { id, receivedAt, form: entry.form, name, email, phone, member, message, details: JSON.stringify(rest), status: notifyStatus });
      saved = true;
    } catch (e) {
      console.error('inquiry not saved', id, e && e.message);
    }
  }

  if (!entry.spam) {
    let held = false;
    if (saved) { try { held = await overHourlyCap(db, now); } catch { held = false; } }
    notifyStatus = held ? 'held_hourly_cap' : await notify(env, entry, id, receivedAt, fetcher);
    if (saved) {
      try { await db.prepare('UPDATE inquiries SET notify_status = ? WHERE id = ?').bind(notifyStatus, id).run(); } catch (e) {
        console.error('notify status not saved', id, e && e.message);
      }
    }
    if (notifyStatus !== 'sent') console.error('inquiry email', id, notifyStatus);
  }

  const ok = saved || notifyStatus === 'sent' || entry.spam;
  return ok ? { status: 200, ok: true, saved, notifyStatus } : { status: 503, ok: false, error: 'Something went wrong and your message was not sent. Please try again in a few minutes.' };
}

/** Reads the request, refuses other sites, and answers with JSON or a small page when JavaScript is off. */
export async function serve(request, env, deps) {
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
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return reply(413, false, 'That message is too long.');

  let raw;
  try {
    raw = Object.fromEntries(await request.formData());
  } catch {
    return reply(400, false, 'The form could not be read. Please try again.');
  }
  const result = await handle(raw, env, deps);
  return reply(result.status, result.ok, result.ok ? 'Your message was received.' : result.error);
}
