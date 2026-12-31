#!/usr/bin/env node
// Adds or removes a club member in one step, then rebuilds and checks the site.
//   npm run member -- list
//   npm run member -- add --name "Jane Doe" --business "Doe Florist" --category "Florist" --group community-family --town Stuart
//   npm run member -- remove "Jane Doe"
// The plain-English guides are docs/guides/add-a-member.md and remove-a-member.md.

import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseFrontMatter } from './lib/markdown.mjs';

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const slugify = (s) => s.toLowerCase().replace(/^(dr|mr|mrs|ms)\.?\s+/, '').replace(/,.*$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stop = (message) => { throw new Error(message); };

// Same layout as the hand-written files: word lists and open professions stay on one line each.
export const format = (data) =>
  JSON.stringify(data, null, 2)
    .replace(/\[\n\s+("(?:[^"\\]|\\.)*"(?:,\n\s+"(?:[^"\\]|\\.)*")*)\n\s+\]/g, (_, list) => `[${list.replace(/,\n\s+/g, ', ')}]`)
    .replace(/\{\n\s+("name": "(?:[^"\\]|\\.)*"(?:,\n\s+"(?:keywords|featured)": [^\n]+?)*)\n\s+\}/g, (_, seat) => `{ ${seat.replace(/,\n\s+/g, ', ')} }`) + '\n';

const files = (src) => ({
  members: join(src, 'data/members.json'),
  open: join(src, 'data/open-professions.json'),
  presenters: join(src, 'data/presenters.json'),
  panels: join(src, 'data/panels.json'),
  categories: join(src, 'data/categories.json'),
  redirects: join(src, 'static/_redirects'),
  posts: join(src, 'content/posts'),
  page: (slug) => join(src, `content/members/${slug}.md`),
});
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

// Cloudflare can keep showing a deleted page for up to a week, so a removed member's old address is sent to the
// member list. A forward older than 30 days is dropped the next time someone runs this command.
const FORWARD = /^# Removed (\d{4}-\d{2}-\d{2})\n\/members\/([a-z0-9-]+)\/\*[^\n]*\n/gm;
function setForward(path, slug, on, today = new Date()) {
  const kept = readFileSync(path, 'utf8').replace(FORWARD, (line, date, old) => (old === slug || today - new Date(date) > 30 * 86400000 ? '' : line));
  writeFileSync(path, kept.replace(/\n*$/, '\n') + (on ? `# Removed ${today.toISOString().slice(0, 10)}\n/members/${slug}/*  /members/  302\n` : ''));
}

/** Takes a member off the site and opens their seat. Changes nothing if a question has to be answered first. */
export function removeMember(src, who, { seat, articles } = {}) {
  const f = files(src);
  const data = read(f.members);
  const found = data.members.filter((m) => same(m.name, who) || same(m.slug, who));
  if (found.length !== 1) stop(`No member is called "${who}". Run "npm run member -- list" to see the names.`);
  const member = found[0];
  const posts = readdirSync(f.posts).filter((file) => file.endsWith('.md')).map((file) => ({ path: join(f.posts, file), text: readFileSync(join(f.posts, file), 'utf8') }));
  const theirs = posts.filter((p) => parseFrontMatter(p.text).data.author === member.slug);
  const slugOf = (p) => parseFrontMatter(p.text).data.slug || basename(p.path, '.md');
  const onPanel = read(f.panels).panels.filter((panel) => theirs.some((p) => slugOf(p) === panel.post));
  if (theirs.length && !articles) {
    stop(`${member.name} is the author of: ${theirs.map((p) => `"${parseFrontMatter(p.text).data.title}"`).join(', ')}. Ask the admin, then add --articles remove (take them down) or --articles <another member's slug> (keep them under that name).${onPanel.length ? ' One of them is a panel page, with its video. Taking it down removes the other speakers too.' : ''} Nothing was changed.`);
  }
  if (theirs.length && articles !== 'remove' && !data.members.some((m) => m.slug === articles && m !== member)) stop(`--articles must be "remove" or another member's slug, not "${articles}". Nothing was changed.`);

  const done = [];
  data.members = data.members.filter((m) => m !== member);
  writeFileSync(f.members, format(data));
  setForward(f.redirects, member.slug, true);
  done.push(`Took ${member.name} off the member list. Their old page address now goes to the list.`);
  if (existsSync(f.page(member.slug))) { rmSync(f.page(member.slug)); done.push('Deleted their page copy.'); }
  if (member.photo && existsSync(join(src, 'assets', member.photo))) { rmSync(join(src, 'assets', member.photo)); done.push('Deleted their photo.'); }
  for (const p of theirs) {
    if (articles === 'remove') rmSync(p.path);
    else writeFileSync(p.path, p.text.replace(/^author:.*$/m, `author: ${articles}`));
  }
  if (articles === 'remove' && onPanel.length) {
    const file = read(f.panels);
    writeFileSync(f.panels, JSON.stringify({ ...file, panels: file.panels.filter((panel) => !onPanel.some((o) => o.slug === panel.slug)) }, null, 2) + '\n');
    done.push('Took down their panel page.');
  }
  if (theirs.length) done.push(articles === 'remove' ? `Took down ${theirs.length} of their articles.` : `Moved ${theirs.length} of their articles to ${articles}.`);

  const talks = read(f.presenters);
  if ([...talks.upcoming, ...talks.past].some((t) => t.member === member.slug)) {
    talks.upcoming = talks.upcoming.filter((t) => t.member !== member.slug);
    talks.past = talks.past.map((t) => (t.member === member.slug ? { ...t, member: null, who: member.name } : t));
    writeFileSync(f.presenters, JSON.stringify(talks, null, 2) + '\n');
    done.push('Took their upcoming talks off the schedule. Past talks keep their name.');
  }

  const open = read(f.open);
  const name = seat || member.category;
  if (!open.professions.some((p) => same(p.name, name))) {
    const words = (member.keywords || []).filter((k) => !same(k, name));
    // Slot it in by name and leave the rest of the club's list in its own order.
    const after = open.professions.findIndex((p) => p.name.localeCompare(name) > 0);
    open.professions.splice(after < 0 ? open.professions.length : after, 0, { name, ...(words.length ? { keywords: words } : {}), featured: true });
    writeFileSync(f.open, format(open));
  }
  done.push(`Opened the seat: ${name}.`);

  const left = [];
  for (const p of posts.filter((x) => existsSync(x.path))) {
    if ([member.name, member.business].some((t) => readFileSync(p.path, 'utf8').includes(t))) left.push(p.path.slice(src.length + 1));
  }
  if (left.length) done.push(`Still named in ${left.join(', ')}. Ask the admin whether to change that.`);
  return done;
}

/** Adds a member and closes their seat. Refuses a second member in the same profession. */
export function addMember(src, d) {
  const f = files(src);
  const data = read(f.members);
  const groups = read(f.categories).filter((c) => !c.blogOnly).map((c) => c.slug);
  const missing = ['name', 'business', 'category', 'group', 'town'].filter((k) => !d[k]);
  if (missing.length) stop(`Still needed: ${missing.join(', ')}. Nothing was changed.`);
  if (!groups.includes(d.group)) stop(`"group" must be one of: ${groups.join(', ')}. Nothing was changed.`);
  if (d.website && !/^https?:\/\/[^\s]+\.[^\s]+$/.test(d.website)) stop('"website" must be a full address, like https://doeflorist.com. Nothing was changed.');
  const holder = data.members.find((m) => same(m.category, d.category));
  if (holder) stop(`${holder.name} already holds the ${holder.category} seat, and the club has one seat per profession. Nothing was changed.`);
  const slug = slugify(d.name);
  if (data.members.some((m) => m.slug === slug || same(m.name, d.name))) stop(`${d.name} is already on the member list. Nothing was changed.`);
  if (d.photo && !(existsSync(d.photo) && /^\.(jpe?g|png|webp)$/i.test(extname(d.photo)))) stop(`Can't find a .jpg, .png or .webp photo at ${d.photo}. Nothing was changed.`);
  const open = read(f.open);
  const fills = d.fills || d.category;
  if (d.fills && !open.professions.some((p) => same(p.name, d.fills))) stop(`"${d.fills}" isn't on the open professions list. Nothing was changed.`);

  const done = [];
  const photo = d.photo ? `img/members/${slug}${extname(d.photo).toLowerCase()}` : null;
  if (photo) copyFileSync(d.photo, join(src, 'assets', photo));
  const member = {
    slug, ...(photo ? { photo } : {}), name: d.name, ...(d.goesby ? { goesBy: d.goesby } : {}), business: d.business, category: d.category, group: d.group,
    title: d.title || null, town: d.town, website: d.website || null,
    websiteLabel: d.website ? d.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : null, websiteNote: null,
    keywords: (d.keywords || '').split(',').map((k) => k.trim()).filter(Boolean),
  };
  const lastInGroup = data.members.map((m) => m.group).lastIndexOf(d.group);
  data.members.splice(lastInGroup < 0 ? data.members.length : lastInGroup + 1, 0, member);
  writeFileSync(f.members, format(data));
  setForward(f.redirects, slug, false);
  done.push(`Added ${d.name}, ${d.business}. Their page is /members/${slug}/.`);
  if (open.professions.some((p) => same(p.name, fills))) {
    open.professions = open.professions.filter((p) => !same(p.name, fills));
    writeFileSync(f.open, format(open));
    done.push(`Closed the seat: ${fills}.`);
  } else done.push(`"${fills}" wasn't on the open professions list. If it's there under another name, take that name off the list in src/data/open-professions.json.`);
  if (!photo) done.push('No photo yet, so their initials show.');
  done.push(`No page copy yet. To add some, create src/content/members/${slug}.md (see docs/guides/update-a-member.md).`);
  return done;
}

/* ---------- Command line ---------- */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const src = dirname(fileURLToPath(import.meta.url));
  const [action, ...rest] = process.argv.slice(2);
  const options = {};
  const words = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i].startsWith('--')) options[rest[i].slice(2).toLowerCase()] = rest[++i];
    else words.push(rest[i]);
  }
  try {
    if (action === 'list') {
      for (const m of read(files(src).members).members) console.log(`${m.name}: ${m.category} (${m.business})`);
    } else if (action === 'add' || action === 'remove') {
      const done = action === 'add' ? addMember(src, options) : removeMember(src, words.join(' '), options);
      console.log(done.map((x) => `- ${x}`).join('\n') + '\n');
      process.exitCode = spawnSync(process.execPath, [join(src, 'build.mjs')], { stdio: 'inherit' }).status;
    } else stop('Use "list", "add" or "remove". See docs/guides/add-a-member.md.');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
