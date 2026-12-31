#!/usr/bin/env node
// Builds the site into ../site from the data in ./data and ./content.
// Zero dependencies: run `node src/build.mjs` from the build folder (Node 18+).
// Unfinished copy never reaches a page: posts and member copy marked `sample: true` are left out, and so is
// anything still in [square brackets]. After building it checks the output: search listing matches
// data/site.json, no unfinished text, every internal link and #anchor resolves, images are stored locally, and no dollar amounts,
// emails, or phone numbers slipped in.

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync, copyFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontMatter, renderMarkdown, wordCount } from './lib/markdown.mjs';
import { describeEvent, formatIsoDate, minutes } from './lib/events.mjs';
import { isPlaceholder } from './lib/html.mjs';
import { layout } from './templates/layout.mjs';
import * as P from './templates/pages.mjs';

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(SRC, '..', 'site');
const readJSON = (p) => JSON.parse(readFileSync(join(SRC, p), 'utf8'));

/* ---------- Load data ---------- */
const site = readJSON('data/site.json');
const club = readJSON('data/club.json');
const categories = readJSON('data/categories.json');
const membersFile = readJSON('data/members.json');
const members = membersFile.members;
const open = readJSON('data/open-professions.json');
const presenters = readJSON('data/presenters.json');
const eventsFile = readJSON('data/events.json');
const events = eventsFile.events;
const panelsFile = readJSON('data/panels.json');
const panels = panelsFile.panels;

const categoriesBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
const membersBySlug = Object.fromEntries(members.map((m) => [m.slug, m]));
const groupOf = (m) => categoriesBySlug[m.group];

const memberContent = {};
for (const file of readdirSync(join(SRC, 'content/members')).filter((f) => f.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, '');
  const { data, body } = parseFrontMatter(readFileSync(join(SRC, 'content/members', file), 'utf8'));
  memberContent[slug] = { data, md: body };
}

const posts = readdirSync(join(SRC, 'content/posts'))
  .filter((f) => f.endsWith('.md'))
  .map((file) => {
    const { data, body } = parseFrontMatter(readFileSync(join(SRC, 'content/posts', file), 'utf8'));
    return { ...data, slug: data.slug || file.replace(/\.md$/, ''), md: body, minutes: Math.max(1, Math.round(wordCount(body) / 220)) };
  })
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
const postsBySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));

/* ---------- Validate data (fail loudly, with a useful message) ---------- */
const problems = [];
if (!/^https:\/\/[a-z0-9.-]+$/.test(site.address || '')) problems.push('site.json: "address" must look like https://www.example.com, with no slash at the end');
if (typeof site.listedInSearch !== 'boolean') problems.push('site.json: "listedInSearch" must be true or false');
const slugOk = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
const seen = new Set();
for (const m of members) {
  for (const f of ['slug', 'name', 'business', 'category', 'group', 'town']) if (!m[f]) problems.push(`members.json: ${m.name || m.slug} is missing "${f}"`);
  if (!slugOk(m.slug)) problems.push(`members.json: slug "${m.slug}" should be lowercase-with-dashes`);
  if (seen.has(m.slug)) problems.push(`members.json: duplicate slug "${m.slug}"`);
  seen.add(m.slug);
  if (!categoriesBySlug[m.group] || categoriesBySlug[m.group].blogOnly) problems.push(`members.json: ${m.name} has unknown group "${m.group}"`);
}
for (const [, slug] of readFileSync(join(SRC, 'static/_redirects'), 'utf8').matchAll(/^\/members\/([a-z0-9-]+)\//gm)) if (membersBySlug[slug]) problems.push(`static/_redirects sends ${slug}'s page to the member list; remove that line`);
for (const slug of Object.keys(memberContent)) if (!membersBySlug[slug]) problems.push(`content/members/${slug}.md has no matching member in members.json`);
for (const p of posts) {
  for (const f of ['title', 'category', 'author', 'excerpt']) if (!p[f]) problems.push(`post ${p.slug}: missing "${f}"`);
  if (!categoriesBySlug[p.category]) problems.push(`post ${p.slug}: unknown category "${p.category}"`);
  if (!membersBySlug[p.author]) problems.push(`post ${p.slug}: author "${p.author}" is not in members.json`);
  if (p.type && p.type !== 'spotlight') problems.push(`post ${p.slug}: "type" can only be "spotlight" (recaps use "recap: true"; leave it out for an article)`);
}
for (const [slug, c] of Object.entries(memberContent)) {
  if (c.data.sample === false && !c.data.source) problems.push(`content/members/${slug}.md: say where the copy came from in "source" before publishing it`);
  if (c.data.faq && !Array.isArray(c.data.faq)) problems.push(`content/members/${slug}.md: "faq" must be a list of "Question? | Answer" lines`);
  for (const item of c.data.faq || []) if (!String(item).includes('|')) problems.push(`content/members/${slug}.md: FAQ "${item}" needs a "|" between the question and the answer`);
}
for (const row of [...presenters.upcoming, ...presenters.past]) {
  if (row.member && !membersBySlug[row.member]) problems.push(`presenters.json: unknown member "${row.member}"`);
  if (row.recap && !postsBySlug[row.recap]) problems.push(`presenters.json: unknown recap post "${row.recap}"`);
}
if (!Array.isArray(events)) {
  problems.push('events.json: "events" must be a list');
} else {
  events.forEach((event, i) => {
    if (!describeEvent(event)) {
      const name = event && event.title ? `"${event.title}"` : `item ${i + 1}`;
      problems.push(`events.json: ${name} needs a title, a time, and either "weekly" (a day name, such as "Wednesday") or "date" (YYYY-MM-DD), but not both. "place", if you set it, is a place name.`);
    }
  });
}
// The breakfast is described in club.json, in events.json and in articles. They have to agree.
const { day, time } = club.meeting;
if (minutes(time) === null) problems.push(`club.json: the meeting time "${time}" must look like "7:30 AM"`);
for (const e of Array.isArray(events) ? events : []) {
  if (e.title === 'Weekly breakfast' && (e.weekly !== day || !String(e.time).startsWith(`${time.replace(/ [AP]M$/, '')} to `))) {
    problems.push(`The breakfast is ${day} at ${time} in club.json, but ${e.weekly}, ${e.time} in events.json. Make them match.`);
  }
}
for (const post of posts) {
  const said = /\b(?:every|each) \w+day at (\d{1,2}:\d{2} [AP]M)/i.exec(post.md);
  if (said && said[1] !== time) problems.push(`${post.slug}.md says breakfast is at ${said[1]}, but club.json says ${time}. Make them match.`);
}
if (!Array.isArray(panels)) {
  problems.push('panels.json: "panels" must be a list');
} else {
  const panelSlugs = new Set();
  panels.forEach((panel, i) => {
    const name = panel && panel.slug ? `"${panel.slug}"` : `item ${i + 1}`;
    if (!panel || !slugOk(panel.slug)) problems.push(`panels.json: ${name} needs a lowercase-with-dashes slug`);
    else if (panelSlugs.has(panel.slug)) problems.push(`panels.json: duplicate slug "${panel.slug}"`);
    else panelSlugs.add(panel.slug);
    const post = panel && postsBySlug[panel.post];
    if (!post) problems.push(`panels.json: ${name} points at an unknown post "${panel && panel.post}"`);
    else if (!formatIsoDate(post.date)) problems.push(`panels.json: ${name} uses post "${post.slug}", which needs a real date (YYYY-MM-DD)`);
    else if (!/<video[\s>][\s\S]*<\/video>/.test(post.md)) problems.push(`panels.json: ${name} uses post "${post.slug}", which has no video`);
  });
}
if (problems.length) {
  console.error('Data problems:\n  ' + problems.join('\n  '));
  process.exit(1);
}

/* ---------- Leave out what isn't ready ---------- */
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
const livePosts = posts.filter((p) => p.sample === false);
const livePostSlugs = new Set(livePosts.map((p) => p.slug));
const postsByAuthor = {};
for (const p of livePosts) (postsByAuthor[p.author] ||= []).push(p);
const livePanels = panels.filter((p) => livePostSlugs.has(p.post));
const liveContent = Object.fromEntries(Object.entries(memberContent).filter(([, c]) => c.data.sample === false));
for (const c of Object.values(liveContent)) for (const [k, v] of Object.entries(c.data)) if (isPlaceholder(v)) delete c.data[k];
const liveEvents = events.filter((e) => !e.date || e.date >= today);
const ready = (row) => ![row.when, row.who, row.topic].some(isPlaceholder);
const liveRows = (rows) => rows.filter(ready).map((row) => ({ ...row, recap: livePostSlugs.has(row.recap) ? row.recap : null }));
const livePresenters = { upcoming: liveRows(presenters.upcoming), past: liveRows(presenters.past) };
const postCategories = categories.filter((c) => livePosts.some((p) => p.category === c.slug));
const hasPosts = livePosts.length > 0;

/* ---------- Render ---------- */
const relRoot = (path) => {
  const depth = path.split('/').length - 1;
  return depth ? '../'.repeat(depth) : './';
};
const makeU = (path, absolute = false) => (target) => {
  if (/^([a-z]+:|#)/i.test(target)) return target;
  return absolute ? target : relRoot(path) + target.replace(/^\//, '');
};

const base = { club, categories, categoriesBySlug, members, membersBySlug, membersMeta: membersFile, groupOf, open, presenters: livePresenters, posts: livePosts, postsBySlug, postsByAuthor, postCategories, hasPosts, memberContent: liveContent, events: liveEvents, panels: livePanels, site, year: today.slice(0, 4) };

// Each entry: the output path (needed first, so links can be made relative) and how to render it.
const jobs = [
  ['index.html', (c) => P.home(c)],
  ['about/index.html', (c) => P.about(c)],
  ['code-of-conduct/index.html', (c) => P.conduct(c)],
  ['membership/index.html', (c) => P.membership(c)],
  ['events/index.html', (c) => P.events(c)],
  ['calendar/index.html', (c) => P.calendarPage(c)],
  ...livePanels.map((panel) => [`panels/${panel.slug}/index.html`, (c) => P.panelPage(panel, c)]),
  ['how-referrals-work/index.html', (c) => P.referrals(c)],
  ['presenters/index.html', (c) => P.presentersPage(c)],
  ['members/index.html', (c) => P.directory(c)],
  ...members.map((m) => [`members/${m.slug}/index.html`, (c) => P.memberPage(m, c)]),
  ...(hasPosts ? [['blog/index.html', (c) => P.blogIndex(c)]] : []),
  ...postCategories.map((cat) => [`blog/category/${cat.slug}/index.html`, (c) => P.blogCategory(cat, c)]),
  ...livePosts.map((p) => [`blog/${p.slug}/index.html`, (c) => P.postPage(p, c)]),
  ['contact/index.html', (c) => P.contact(c)],
  ['privacy/index.html', (c) => P.privacy(c)],
  ['404.html', (c) => P.notFound(c), true],
];

rmSync(OUT, { recursive: true, force: true });
const written = [];
for (const [path, render, absolute] of jobs) {
  const u = makeU(path, absolute);
  const link = (href) => (href.startsWith('/') ? u(href) : href);
  // Markdown is rendered per page so its site links come out relative to that page.
  for (const p of livePosts) p.html = renderMarkdown(p.md, link);
  for (const c of Object.values(liveContent)) c.html = renderMarkdown(c.md, link);
  const page = render({ ...base, u });
  if (page.path !== path) throw new Error(`Page path mismatch: ${page.path} vs ${path}`);
  const html = layout(page, { club, u, site, hasPosts, year: base.year });
  const file = join(OUT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  written.push(path);
}

/* ---------- Static extras ---------- */
const copyDir = (from, to) => {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const a = join(from, name), b = join(to, name);
    statSync(a).isDirectory() ? copyDir(a, b) : copyFileSync(a, b);
  }
};
copyDir(join(SRC, 'assets'), join(OUT, 'assets'));
copyFileSync(join(SRC, 'static/favicon.svg'), join(OUT, 'favicon.svg'));
// When the site is listed, only the club's own address is: the pages.dev copies stay out of search.
const HIDE = '/*\n  X-Robots-Tag: noindex\n';
let headers = readFileSync(join(SRC, 'static/_headers'), 'utf8');
if (!headers.includes(HIDE)) throw new Error('static/_headers lost its X-Robots-Tag rule');
if (site.listedInSearch) headers = headers.replace(HIDE, 'https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n\n/*\n');
writeFileSync(join(OUT, '_headers'), headers);
// Panel pages repeat their article, so only the article is listed.
const pageUrls = written.filter((p) => p !== '404.html' && !p.startsWith('panels/')).map((p) => `${site.address}/${p.replace(/index\.html$/, '')}`);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pageUrls.map((x) => `  <url><loc>${x}</loc></url>`).join('\n')}\n</urlset>\n`);
// Crawlers must be able to open pages to see noindex, so nothing is blocked here either way.
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n${site.listedInSearch ? `\nSitemap: ${site.address}/sitemap.xml\n` : ''}`);
copyFileSync(join(SRC, 'static/_redirects'), join(OUT, '_redirects'));
copyFileSync(join(SRC, 'static/_routes.json'), join(OUT, '_routes.json'));

/* ---------- Checks ---------- */
const errors = [];
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const idsOf = {};
const pageHtml = {};
for (const path of written) {
  const html = readFileSync(join(OUT, path), 'utf8');
  pageHtml[path] = html;
  idsOf[path] = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const hidden = html.includes('<meta name="robots" content="noindex">');
  if (hidden !== (!site.listedInSearch || path === '404.html')) errors.push(`${path}: search listing doesn't match data/site.json`);
  const t = text(html);
  const unfinished = t.match(/\[[^\]]*(?:to be |to confirm|to come|TBD|supplied|placeholder)[^\]]*\]/i);
  if (unfinished) errors.push(`${path}: unfinished text ${unfinished[0]}`);
  if (/\$\s?\d|\b\d+\s?(dollars|usd)\b/i.test(t) || /\$/.test(t)) errors.push(`${path}: looks like a dollar amount`);
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(t)) errors.push(`${path}: contains an email address`);
  if (/\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/.test(t)) errors.push(`${path}: contains a phone number`);
  if (/<img[^>]+src="(https?:)?\/\//i.test(html)) errors.push(`${path}: an image is loaded from another site; store it in src/assets/img instead`);
  if (html.includes('Exec-Club-Year-End-Panel-Notes-2026-12-09.pdf')) errors.push(`${path}: links to the year-end panel notes PDF`);
}
for (const path of written) {
  if (path === '404.html') continue; // root-absolute links, checked by the server
  for (const [, attr, raw] of pageHtml[path].matchAll(/\s(href|src)="([^"]+)"/g)) {
    if (/^([a-z]+:|\/\/)/i.test(raw)) continue;
    const [beforeHash, hash] = raw.split('#');
    const target = beforeHash.split('?')[0];
    let resolved = target === '' ? path : posix.normalize(posix.join(posix.dirname(path), target));
    if (target === '' || target.endsWith('/') || target === '.' || target === './') resolved = target === '' ? path : posix.join(resolved, 'index.html');
    if (!existsSync(join(OUT, resolved))) { errors.push(`${path}: broken ${attr} "${raw}"`); continue; }
    if (hash && resolved.endsWith('.html') && idsOf[resolved] && !idsOf[resolved].has(hash)) errors.push(`${path}: missing anchor "${raw}"`);
  }
}

try {
  const routes = JSON.parse(readFileSync(join(OUT, '_routes.json'), 'utf8'));
  const include = Array.isArray(routes.include) ? routes.include : [];
  const exclude = Array.isArray(routes.exclude) ? routes.exclude : [];
  if (routes.version !== 1 || include.join(' ') !== '/api/inquiry' || exclude.length !== 0) {
    errors.push('_routes.json must invoke Pages Functions only on /api/inquiry so the rest of the site stays static');
  }
} catch {
  errors.push('_routes.json is missing or is not valid JSON');
}

console.log(`Built ${written.length} pages into ${relative(process.cwd(), OUT) || OUT}`);
console.log(`  ${members.length} members (${Object.keys(liveContent).length} with page copy), ${livePosts.length} posts, ${liveEvents.length} events, ${livePanels.length} panels`);
const drafts = [...posts.filter((p) => p.sample !== false).map((p) => `post ${p.slug}`), ...Object.keys(memberContent).filter((k) => !liveContent[k]).map((k) => `copy for ${k}`)];
if (drafts.length) console.log(`  Not published (sample: true): ${drafts.join(', ')}`);
console.log(`  Search engines: ${site.listedInSearch ? `listed at ${site.address}` : 'asked not to list the site'}`);
if (errors.length) {
  console.error(`\n${errors.length} check(s) failed:\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('  Checks passed: search setting on every page, no unfinished text, links and anchors resolve, images are local, no dollar amounts, emails, or phone numbers.');
