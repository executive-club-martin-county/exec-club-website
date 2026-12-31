#!/usr/bin/env node
// Keeps the guides honest.
//   npm run docs                 updates the lists of guides in AGENTS.md and docs/README.md
//   node src/docs.mjs --check    checks the guides and changes nothing (part of `npm run check`)
// The plain-English version is docs/guides/write-a-guide.md.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseFrontMatter } from './lib/markdown.mjs';

const SECTIONS = ['Before you start', 'Steps', 'Check', 'Gotchas'];
const LISTS = /(<!-- guides:start[^\n]*-->\n)[\s\S]*?(<!-- guides:end -->)/;
const EXAMPLE = /jane-doe|short-title-with-dashes|add-a-sponsor|[<*]/; // made-up names used in examples
const EXPLAINED = /^(src\/[a-z-]+\.mjs|functions\/|migrations\/|\.github\/workflows\/)/; // code whose behavior a guide explains
const DAY = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);

const walk = (root, dir) => {
  if (!existsSync(join(root, dir))) return [];
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    return statSync(join(root, path)).isDirectory() ? walk(root, path) : [path.split(sep).join('/')];
  });
};

export function loadGuides(root) {
  return walk(root, 'docs/guides').filter((p) => p.endsWith('.md')).map((path) => {
    const { data, body } = parseFrontMatter(readFileSync(join(root, path), 'utf8'));
    return { path, body, ...data, covers: data.covers || [] };
  }).sort((a, b) => (a.who === b.who ? String(a.title).localeCompare(String(b.title)) : a.who === 'anyone' ? -1 : 1));
}

/** The two files that list the guides, as they should read. */
export function lists(root) {
  const guides = loadGuides(root);
  const who = (g) => (g.who === 'admin' ? 'A club admin' : 'Anyone');
  const ai = ['| Task | Someone might say | Guide | Who can ask |', '|---|---|---|---|',
    ...guides.map((g) => `| ${g.title} | "${g.ask}" | \`${g.path}\` | ${who(g)} |`)];
  const people = (admin) => ['| You could say | Guide |', '|---|---|',
    ...guides.filter((g) => (g.who === 'admin') === admin).map((g) => `| "${g.ask}" | [${g.title}](${g.path.replace('docs/', '')}) |`)];
  const fill = (path, lines) => {
    const now = readFileSync(join(root, path), 'utf8');
    if (!LISTS.test(now)) throw new Error(`${path} lost its guides:start and guides:end markers`);
    return { path, now, next: now.replace(LISTS, (_, a, b) => `${a}${lines.join('\n')}\n${b}`) };
  };
  return [fill('AGENTS.md', ai), fill('docs/README.md', ['**Anyone:**', '', ...people(false), '', '**Club admins:**', '', ...people(true)])];
}

/** Files changed since main, or null when git can't say. */
function changedFiles(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  try {
    const base = `origin/${process.env.GITHUB_BASE_REF || 'main'}`;
    return [...new Set([...git('diff', '--name-only', `${base}...HEAD`), ...git('diff', '--name-only', 'HEAD'), ...git('ls-files', '--others', '--exclude-standard')])];
  } catch { return null; }
}

export function checkDocs(root, { changed = changedFiles(root), today = new Date() } = {}) {
  const problems = [];
  const notes = [];
  const read = (p) => readFileSync(join(root, p), 'utf8');
  const guides = loadGuides(root);
  const scripts = JSON.parse(read('package.json')).scripts;
  const docs = ['README.md', 'AGENTS.md', ...walk(root, 'docs').filter((p) => p.endsWith('.md')), ...walk(root, '.agents').filter((p) => p.endsWith('.md')), '.github/pull_request_template.md'].filter((p) => existsSync(join(root, p)));

  for (const g of guides) {
    for (const f of ['title', 'ask', 'version', 'checked']) if (!g[f]) problems.push(`${g.path}: "${f}" is missing from the top block`);
    if (!['anyone', 'admin'].includes(g.who)) problems.push(`${g.path}: "who" must be anyone or admin`);
    const found = [...g.body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    if (found.join() !== SECTIONS.join()) problems.push(`${g.path}: needs these four sections, in this order: ${SECTIONS.join(', ')}`);
    for (const c of g.covers) if (!existsSync(join(root, c))) problems.push(`${g.path}: "covers" names ${c}, which doesn't exist`);
  }

  for (const path of docs) {
    const text = read(path);
    const { data, body } = parseFrontMatter(text);
    const version = data.version ?? (/^\*\*Version:\*\* (\S+)/m.exec(text) || [])[1];
    const rows = [...text.matchAll(/^\| (\d+\.\d+)[^|]*\|/gm)].map((m) => m[1]);
    if (version !== undefined && rows.at(-1) !== String(version)) problems.push(`${path}: version ${version} has no matching last row in the table at the bottom`);
    if (path.startsWith('docs/') && !/^\d{4}-\d{2}-\d{2}$/.test(data.checked || '')) problems.push(`${path}: "checked" must be a date, like 2027-01-31`);
    else if (data.checked > iso(new Date(+today + DAY))) problems.push(`${path}: "checked" is in the future`);
    else if (data.checked && today - new Date(data.checked) > 180 * DAY) notes.push(`${path} was last checked ${data.checked}. Read it, fix what's wrong, and update "checked".`);

    const prose = body.replace(/^( *)```[\s\S]*?^\1```/gm, '');
    for (const [, href] of prose.replace(/`[^`\n]*`/g, '').matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^([a-z]+:|#)/i.test(href)) continue;
      if (!existsSync(join(root, posix.join(posix.dirname(path), href.split('#')[0])))) problems.push(`${path}: broken link to ${href}`);
    }
    for (const [, p] of prose.matchAll(/`((?:src|docs|functions|migrations|\.github|\.agents)\/[^`\s]*)`/g)) {
      if (!EXAMPLE.test(p) && !existsSync(join(root, p))) problems.push(`${path}: names ${p}, which doesn't exist`);
    }
    for (const [, name] of text.matchAll(/\bnpm run ([a-z-]+)/g)) if (!scripts[name]) problems.push(`${path}: names "npm run ${name}", which doesn't exist`);
  }

  // Everything a volunteer might change has to be in a guide.
  const covered = new Set(guides.flatMap((g) => g.covers));
  for (const p of [...walk(root, 'src/data'), ...walk(root, 'functions'), ...readdirSync(join(root, 'src')).filter((n) => n.endsWith('.mjs') && !n.endsWith('.test.mjs')).map((n) => `src/${n}`)]) {
    if (!covered.has(p)) problems.push(`${p} isn't in any guide. Add it to "covers" in the guide that explains it.`);
  }

  for (const { path, now, next } of lists(root)) if (now !== next) problems.push(`${path}: the list of guides is out of date. Run "npm run docs".`);
  if (existsSync(join(root, 'CLAUDE.md')) && read('CLAUDE.md').trim() !== '@AGENTS.md') problems.push('CLAUDE.md must contain only "@AGENTS.md", so every AI reads the same rules');
  if (read('AGENTS.md').split('\n').length > 150) problems.push('AGENTS.md is over 150 lines. AIs follow long instructions less reliably; move details into a guide.');

  // The repository is public. Example addresses are fine; real ones aren't.
  for (const p of [...docs, ...walk(root, 'src/data'), ...walk(root, 'src/content')]) {
    const text = read(p);
    if ([...text.matchAll(/[\w.%+-]+@([\w-]+\.)+[a-z]{2,}/gi)].some(([m]) => !/@(.*\.)?example\.com$/i.test(m))) problems.push(`${p}: contains an email address, and this repository is public`);
    if (/\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/.test(text)) problems.push(`${p}: contains a phone number, and this repository is public`);
  }

  if (changed) {
    const fresh = iso(new Date(+today - DAY));
    for (const g of guides) {
      const code = g.covers.filter((c) => EXPLAINED.test(c) && changed.includes(c));
      // A reminder, not a problem: a harmless code edit shouldn't stop a volunteer.
      if (code.length && !changed.includes(g.path) && g.checked < fresh) notes.push(`${code.join(', ')} changed. Make sure ${g.path} is still right, then update its "checked" date.`);
    }
  } else notes.push("Couldn't compare with main, so nobody checked whether changed code still matches its guide.");
  return { problems, notes, count: guides.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  if (process.argv.includes('--check')) {
    const { problems, notes, count } = checkDocs(root);
    for (const n of notes) console.log(process.env.GITHUB_ACTIONS ? `::warning title=Not blocking::${n}` : `  Note: ${n}`);
    if (problems.length) {
      console.error(`\n${problems.length} problem(s) in the guides:\n  ${problems.join('\n  ')}`);
      process.exit(1);
    }
    console.log(`  ${count} guides checked: links, commands, files and lists all match.\n\nAll checks passed.`);
  } else {
    for (const { path, now, next } of lists(root)) {
      if (now !== next) writeFileSync(join(root, path), next);
      console.log(`${now === next ? 'Already current' : 'Updated'}: ${relative(root, join(root, path))}`);
    }
  }
}
