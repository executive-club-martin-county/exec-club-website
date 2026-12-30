import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDocs, lists } from './docs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const copy = () => {
  const root = mkdtempSync(join(tmpdir(), 'guides-'));
  for (const p of ['README.md', 'AGENTS.md', 'CLAUDE.md', 'package.json', 'docs', 'src', 'functions', 'migrations', '.github', '.agents']) cpSync(join(ROOT, p), join(root, p), { recursive: true });
  const edit = (path, from, to) => {
    const text = readFileSync(join(root, path), 'utf8');
    assert.ok(text.includes(from), `${path} should contain: ${from}`);
    writeFileSync(join(root, path), text.replace(from, to));
  };
  return { root, edit, problems: (o = {}) => checkDocs(root, { changed: [], ...o }).problems.join('\n') };
};

test('the guides pass as they are', () => assert.equal(copy().problems(), ''));

test('a new guide has to be listed, and `npm run docs` lists it', () => {
  const c = copy();
  const guide = readFileSync(join(c.root, 'docs/guides/undo-a-change.md'), 'utf8').replace('title: Undo a change', 'title: Add a sponsor');
  writeFileSync(join(c.root, 'docs/guides/add-a-sponsor.md'), guide);
  assert.match(c.problems(), /AGENTS\.md: the list of guides is out of date/);
  for (const { path, next } of lists(c.root)) writeFileSync(join(c.root, path), next);
  assert.equal(c.problems(), '');
  assert.match(readFileSync(join(c.root, 'AGENTS.md'), 'utf8'), /Add a sponsor/);
});

test('catches broken links, missing files, made-up commands and missing sections', () => {
  const c = copy();
  c.edit('docs/guides/add-a-member.md', '(update-a-member.md)', '(update-member.md)');
  c.edit('docs/guides/update-events.md', '`src/data/events.json`', '`src/data/event.json`');
  c.edit('docs/guides/fix-a-problem.md', 'npm run live-check', 'npm run site-check');
  c.edit('docs/guides/forms.md', '## Gotchas', '## Notes');
  const p = c.problems();
  for (const want of [/broken link to update-member\.md/, /names src\/data\/event\.json/, /"npm run site-check"/, /forms\.md: needs these four sections/]) assert.match(p, want);
});

test('changed code needs a second look at its guide', () => {
  const c = copy();
  const later = { changed: ['src/member.mjs'], today: new Date('2027-03-01') };
  assert.match(c.problems(later), /src\/member\.mjs changed\. Make sure docs\/guides\/add-a-member\.md is still right/);
  c.edit('docs/guides/add-a-member.md', /checked: .*/.exec(readFileSync(join(c.root, 'docs/guides/add-a-member.md'), 'utf8'))[0], 'checked: 2027-03-01');
  assert.doesNotMatch(c.problems(later), /add-a-member/);
});

test('keeps personal contact details and silent edits out', () => {
  const c = copy();
  c.edit('docs/gotchas.md', '# Gotchas\n', '# Gotchas\n\nCall Jane at 772-555-0100 or jane@doeflorist.com.\n');
  c.edit('docs/gotchas.md', 'version: 1.0', 'version: 1.1');
  const p = c.problems();
  for (const want of [/contains an email address/, /contains a phone number/, /version 1\.1 has no matching last row/]) assert.match(p, want);
});

test('points out guides nobody has checked in six months', () => {
  assert.match(checkDocs(ROOT, { changed: [], today: new Date('2027-12-30') }).notes.join('\n'), /was last checked/);
});
