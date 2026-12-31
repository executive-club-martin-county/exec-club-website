import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkDocs, lists } from './docs.mjs';

// A tiny made-up repository, so editing the real guides never breaks these tests.
const guide = (title, covers = '') => `---
title: ${title}
ask: Please ${title.toLowerCase()}
who: anyone
covers:
${covers}version: 1.0
checked: 2027-01-01
---
# ${title}

## Before you start
See [the list](../README.md).
## Steps
Edit \`src/data/events.json\`, then run \`npm run check\`.
## Check
Look at it.
## Gotchas
None.

| 1.0 | 2027-01-01 | Created. |
`;
const LIST = '<!-- guides:start -->\n<!-- guides:end -->\n';
const NOW = new Date('2027-01-02');
const repo = () => {
  const root = mkdtempSync(join(tmpdir(), 'guides-'));
  const write = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const edit = (path, from, to) => { assert.ok(read(path).includes(from)); write(path, read(path).replace(from, to)); };
  const list = () => { for (const { path, next } of lists(root)) write(path, next); };
  write('README.md', '# Site\n');
  write('AGENTS.md', `# Rules\n${LIST}`);
  write('CLAUDE.md', '@AGENTS.md\n');
  write('package.json', '{ "scripts": { "check": "true" } }');
  write('src/member.mjs', '');
  write('src/data/events.json', '{}');
  write('docs/README.md', `---\nchecked: 2027-01-01\n---\n${LIST}`);
  write('docs/guides/update-events.md', guide('Update events', '- src/data/events.json\n- src/member.mjs\n'));
  list();
  return { root, write, read, edit, list, problems: (o = {}) => checkDocs(root, { changed: [], today: NOW, ...o }).problems.join('\n'), notes: (o = {}) => checkDocs(root, { changed: [], today: NOW, ...o }).notes.join('\n') };
};

test('a tidy set of guides passes', () => assert.equal(repo().problems(), ''));

test('a new guide has to be listed, and `npm run docs` lists it', () => {
  const r = repo();
  r.write('docs/guides/add-a-sponsor.md', guide('Add a sponsor'));
  assert.match(r.problems(), /AGENTS\.md: the list of guides is out of date/);
  r.list();
  assert.equal(r.problems(), '');
  assert.match(r.read('AGENTS.md'), /Add a sponsor/);
});

test('catches broken links, missing files, made-up commands and missing sections', () => {
  const r = repo();
  r.edit('docs/guides/update-events.md', '../README.md', '../READ.md');
  r.edit('docs/guides/update-events.md', '`src/data/events.json`', '`src/data/event.json`');
  r.edit('docs/guides/update-events.md', 'npm run check', 'npm run site-check');
  r.edit('docs/guides/update-events.md', '## Gotchas', '## Notes');
  for (const want of [/broken link to \.\.\/READ\.md/, /names src\/data\/event\.json/, /"npm run site-check"/, /needs these four sections/]) assert.match(r.problems(), want);
});

test('a data file nobody wrote a guide for is caught', () => {
  const r = repo();
  r.write('src/data/sponsors.json', '{}');
  assert.match(r.problems(), /src\/data\/sponsors\.json isn't in any guide/);
});

test('changed code asks for a second look at its guide, without blocking', () => {
  const r = repo();
  const later = { changed: ['src/member.mjs'], today: new Date('2027-03-01') };
  assert.match(r.notes(later), /src\/member\.mjs changed\. Make sure docs\/guides\/update-events\.md is still right/);
  assert.equal(r.problems(later), '');
  r.edit('docs/guides/update-events.md', 'checked: 2027-01-01', 'checked: 2027-03-01');
  assert.equal(r.notes(later), '');
});

test('keeps personal contact details and silent edits out', () => {
  const r = repo();
  r.edit('docs/guides/update-events.md', 'None.', 'Call Jane at 772-555-0100 or jane@doeflorist.com.');
  r.edit('docs/guides/update-events.md', 'version: 1.0', 'version: 1.1');
  for (const want of [/contains an email address/, /contains a phone number/, /version 1\.1 has no matching last row/]) assert.match(r.problems(), want);
});

test('points out guides nobody has checked in six months', () => {
  assert.match(checkDocs(repo().root, { changed: [], today: new Date('2027-12-30') }).notes.join('\n'), /was last checked/);
});
