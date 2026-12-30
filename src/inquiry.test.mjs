import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { validate, recipients, buildEmail, handle, serve } from '../functions/_lib/inquiry.js';

const schema = readFileSync(new URL('../migrations/0001_inquiries.sql', import.meta.url), 'utf8');
const contact = { form: 'contact', name: 'Test Person', email: 'test@example.com', topic: 'Something else', message: 'Hello\nthere' };

// A real SQLite database behind the small part of the D1 interface the code uses.
function d1({ broken = false } = {}) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(schema);
  return {
    sql,
    prepare(q) {
      return { bind: (...a) => ({
        async run() { if (broken) throw new Error('down'); return sql.prepare(q).run(...a); },
        async first() { if (broken) throw new Error('down'); return sql.prepare(q).get(...a) ?? null; },
      }) };
    },
  };
}
const mail = (status = 200) => { const calls = []; const f = async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return new Response('{}', { status }); }; f.calls = calls; return f; };
const env = (over = {}) => ({ INQUIRIES_DB: d1(), NOTIFY_TO: 'a@example.com, b@example.com', NOTIFY_FROM: 'Club <club@example.com>', RESEND_API_KEY: 'k', ...over });
const rows = (e) => e.INQUIRIES_DB.sql.prepare('SELECT * FROM inquiries').all();

test('saves the entry and emails everyone on the list', async () => {
  const e = env(); const f = mail();
  const r = await handle(contact, e, { fetcher: f });
  assert.equal(r.ok, true); assert.equal(rows(e).length, 1); assert.equal(rows(e)[0].notify_status, 'sent');
  assert.deepEqual(f.calls[0].body.to, ['a@example.com', 'b@example.com']);
  assert.equal(f.calls[0].body.reply_to, 'test@example.com');
  assert.match(f.calls[0].body.text, /Hello\nthere/);
});
test('keeps the entry when the email fails', async () => {
  const e = env(); const r = await handle(contact, e, { fetcher: mail(500) });
  assert.equal(r.ok, true); assert.equal(rows(e)[0].notify_status, 'failed_500'); assert.equal(rows(e)[0].message, 'Hello\nthere');
});
test('keeps the entry when the network drops', async () => {
  const e = env(); await handle(contact, e, { fetcher: async () => { throw new Error('x'); } });
  assert.equal(rows(e)[0].notify_status, 'failed_network');
});
test('saves without email when email is not set up', async () => {
  const e = env({ RESEND_API_KEY: undefined }); const f = mail(); const r = await handle(contact, e, { fetcher: f });
  assert.equal(r.ok, true); assert.equal(f.calls.length, 0); assert.equal(rows(e)[0].notify_status, 'not_configured');
});
test('still emails when the database is down', async () => {
  const f = mail(); const r = await handle(contact, env({ INQUIRIES_DB: d1({ broken: true }) }), { fetcher: f });
  assert.equal(r.ok, true); assert.equal(f.calls.length, 1);
});
test('never claims success when both fail', async () => {
  const r = await handle(contact, env({ INQUIRIES_DB: undefined }), { fetcher: mail(500) });
  assert.equal(r.ok, false); assert.equal(r.status, 503);
});
test('a filled trap field is saved as spam and not emailed', async () => {
  const e = env(); const f = mail(); await handle({ ...contact, company_url: 'http://x' }, e, { fetcher: f });
  assert.equal(f.calls.length, 0); assert.equal(rows(e)[0].notify_status, 'spam');
});
test('stops emailing past the hourly cap but keeps saving', async () => {
  const e = env(); const f = mail();
  for (let i = 0; i < 32; i++) await handle(contact, e, { fetcher: f });
  assert.equal(f.calls.length, 30); assert.equal(rows(e).length, 32);
  assert.equal(rows(e).filter((r) => r.notify_status === 'held_hourly_cap').length, 2);
});
test('rejects bad input', () => {
  assert.ok(validate({ ...contact, form: 'constructor' }).error);
  assert.ok(validate({ ...contact, email: 'nope' }).error);
  assert.ok(validate({ ...contact, message: '  ' }).error);
  assert.ok(validate({ ...contact, message: 'x'.repeat(5001) }).error);
});
test('a name cannot add lines to the subject', () => {
  const { entry } = validate({ ...contact, name: 'A\r\nBcc: x@example.com' });
  assert.equal(buildEmail(entry, 'id', 'now').subject.includes('\n'), false);
});
test('cleans the recipient list', () => assert.deepEqual(recipients(' a@example.com,,bad, a@example.com ,b@example.com'), ['a@example.com', 'b@example.com']));
test('refuses other sites, and answers with a page when JavaScript is off', async () => {
  const body = () => { const d = new FormData(); Object.entries(contact).forEach(([k, v]) => d.set(k, v)); return d; };
  const post = (headers) => serve(new Request('https://club.example/api/inquiry', { method: 'POST', body: body(), headers }), env(), { fetcher: mail() });
  assert.equal((await post({ origin: 'https://evil.example' })).status, 403);
  const page = await post({ origin: 'https://club.example' });
  assert.equal(page.status, 200); assert.match(await page.text(), /Thank you/);
  assert.deepEqual(await (await post({ accept: 'application/json' })).json(), { ok: true, message: 'Your message was received.' });
});
