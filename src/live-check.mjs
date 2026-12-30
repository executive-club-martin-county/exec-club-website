// Checks the club's real web address from the outside: npm run live-check
// Read-only. It loads pages and looks up domain records; it never sends a form.
import { readFileSync } from 'node:fs';
import { Resolver } from 'node:dns/promises';

const site = JSON.parse(readFileSync(new URL('./data/site.json', import.meta.url), 'utf8'));
const WWW = new URL(site.address).host;
const BARE = WWW.replace(/^www\./, '');
// Records that deliver email for the domain, as they were before the Dec 30, 2026 move. They should never change by accident.
const MX = ['0 smtp.secureserver.net', '10 mailstore1.secureserver.net'];
const MAIL = { smtp: 'smtp.secureserver.net', imap: 'imap.secureserver.net', pop: 'pop.secureserver.net', mail: 'pop.secureserver.net', webmail: 'webmail.secureserver.net', email: 'email.secureserver.net' };
// Pages on the club's old website, and where each should land now.
const OLD = {
  '/our-members': '/members/', '/event-calendar': '/calendar/', '/code-of-conduct': '/code-of-conduct/', '/contact': '/contact/',
  '/f/3-ways-to-verify-income-and-social-security-benefits': '/blog/',
};

let failed = 0;
const report = (ok, name, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok   ' : 'FAIL '} ${name}${detail ? `: ${detail}` : ''}`); };
const why = (e) => e.cause?.code || e.cause?.message || e.code || e.message;
const load = async (url) => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'cache-control': 'no-cache' } });
    return { status: r.status, url: r.url, hidden: /noindex/.test(r.headers.get('x-robots-tag') || ''), body: await r.text() };
  } catch (e) { return { status: 0, url, hidden: false, body: '', error: why(e) }; }
};
const isNew = (page) => page.body.includes(`rel="canonical" href="${site.address}`);

const dns = new Resolver({ timeout: 4000, tries: 2 });
dns.setServers(['1.1.1.1', '8.8.8.8']);
const look = (type, name) => dns.resolve(name, type).catch((e) => [why(e)]);
const [ns, mx, ...mail] = await Promise.all([look('NS', BARE), look('MX', BARE), ...Object.keys(MAIL).map((k) => look('CNAME', `${k}.${BARE}`))]);
console.log(`      nameservers: ${ns.sort().join(', ')}`);
const gotMx = mx.map((r) => (r.exchange ? `${r.priority} ${r.exchange}` : r)).sort();
report(gotMx.join() === [...MX].sort().join(), 'email delivery records', gotMx.join(', '));
Object.entries(MAIL).forEach(([k, want], i) => report(mail[i][0] === want, `${k}.${BARE}`, mail[i][0]));

const starts = [`https://${WWW}/`, `http://${WWW}/`, `https://${BARE}/`, `http://${BARE}/`];
const homes = await Promise.all(starts.map(load));
homes.forEach((p, i) => report(p.status === 200 && p.url === `${site.address}/` && isNew(p), starts[i], p.error || `${p.status} at ${p.url}${isNew(p) ? '' : ' (not the new site)'}`));

const old = Object.entries(OLD);
(await Promise.all(old.map(([from]) => load(`https://${BARE}${from}`)))).forEach((p, i) =>
  report(p.status === 200 && p.url === site.address + old[i][1] && isNew(p), `old link ${old[i][0]}`, p.error || `${p.status} at ${p.url}`));

const [robots, map] = await Promise.all([load(`${site.address}/robots.txt`), load(`${site.address}/sitemap.xml`)]);
report(robots.body.includes(`Sitemap: ${site.address}/sitemap.xml`) && !/^Disallow: \/\s*$/m.test(robots.body), 'robots.txt lets search engines in');
const pages = [...map.body.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const got = await Promise.all(pages.map(load));
const bad = got.filter((p) => p.status !== 200 || !isNew(p));
report(pages.length > 20 && !bad.length, 'every page in the sitemap loads', bad.length ? bad.map((p) => p.url).join(', ') : `${pages.length} pages`);
const hidden = got.filter((p) => p.hidden || /<meta name="robots" content="noindex">/.test(p.body));
report(pages.length > 0 && !hidden.length === site.listedInSearch, `Google ${site.listedInSearch ? 'may list' : 'may not list'} the pages`, `${hidden.length} of ${pages.length} hidden`);

console.log(failed ? `\n${failed} checks failed.` : '\nAll checks passed. Send one form by hand to finish.');
process.exitCode = failed ? 1 : 0;
