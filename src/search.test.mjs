import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SRC = dirname(fileURLToPath(import.meta.url));
const build = (listed, people = []) => {
  const src = join(mkdtempSync(join(tmpdir(), 'club-')), 'src');
  cpSync(SRC, src, { recursive: true });
  const path = join(src, 'data/site.json');
  writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), listedInSearch: listed }));
  const members = join(src, 'data/members.json');
  const list = JSON.parse(readFileSync(members, 'utf8'));
  writeFileSync(members, JSON.stringify({ ...list, members: [...list.members, ...people.map((p) => ({ ...list.members[0], ...p }))] }));
  assert.equal(spawnSync(process.execPath, [join(src, 'build.mjs')]).status, 0);
  return (page) => readFileSync(join(src, '../site', page), 'utf8');
};
// The address each "noindex" header applies to.
const hidden = (headers) => [...headers.matchAll(/^(\S+)\n(?:  .*\n)*?  X-Robots-Tag: noindex$/gm)].map((m) => m[1]);

test('listed: Google may show the club\'s own address, never the pages.dev copies', () => {
  const page = build(true);
  assert.deepEqual(hidden(page('_headers')), ['https://:project.pages.dev/*', 'https://:version.:project.pages.dev/*']);
  assert.doesNotMatch(page('index.html'), /noindex/);
  assert.match(page('404.html'), /noindex/);
  assert.match(page('robots.txt'), /Sitemap: https:\/\/www\.executiveclubmartincounty\.com\/sitemap\.xml/);
  assert.match(page('members/index.html'), /rel="canonical" href="https:\/\/www\.executiveclubmartincounty\.com\/members\/"/);
});

test('not listed: everything stays hidden', () => {
  const page = build(false);
  assert.deepEqual(hidden(page('_headers')), ['/*']);
  assert.match(page('index.html'), /noindex/);
});

test('member page titles lead with the profession and town people search for', () => {
  // Made-up people, so the test holds whoever joins or leaves.
  const page = build(true, [
    { slug: 'jane-doe', name: 'Jane Doe', business: 'Doe Honey', category: 'Beekeeper', searchAs: null, town: 'Stuart' },
    { slug: 'john-roe', name: 'John Roe', business: 'Roe Law', category: 'Attorney – bees', searchAs: 'Bee attorney', town: 'Jensen Beach' },
  ]);
  assert.match(page('members/jane-doe/index.html'), /<title>Beekeeper in Stuart, FL \| Jane Doe, Doe Honey<\/title>/);
  assert.match(page('members/john-roe/index.html'), /<title>Bee attorney in Jensen Beach, FL \| John Roe, Roe Law<\/title>/);
});
