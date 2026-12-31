import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { addMember, removeMember, format } from './member.mjs';

const SRC = dirname(fileURLToPath(import.meta.url));
const json = (src, name) => JSON.parse(readFileSync(join(src, 'data', name), 'utf8'));
// Every test works on its own copy, with a made-up member and profession. Real members come and go; the tests shouldn't notice.
const copy = () => {
  const src = join(mkdtempSync(join(tmpdir(), 'club-')), 'src');
  cpSync(SRC, src, { recursive: true });
  const open = json(src, 'open-professions.json');
  for (const p of open.professions) delete p.featured;
  open.professions.splice(1, 0, { name: 'Beekeeper', keywords: ['honey', 'hives'] });
  writeFileSync(join(src, 'data/open-professions.json'), format(open));
  return src;
};
const builds = (src) => { const r = spawnSync(process.execPath, [join(src, 'build.mjs')], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr); return (page) => readFileSync(join(src, '../site', page), 'utf8'); };
const jane = { name: 'Jane Doe', business: 'Doe Honey', category: 'Beekeeper', group: 'community-family', town: 'Stuart', website: 'https://www.doehoney.example.com/', keywords: 'honey, hives' };

test('saving keeps the data files easy to read', () => {
  const text = `{
  "professions": [
    { "name": "Beekeeper", "keywords": ["honey", "hives"], "featured": true },
    { "name": "Baker" }
  ],
  "members": [
    {
      "slug": "jane-doe",
      "keywords": ["honey, raw", "hives"]
    }
  ]
}
`;
  assert.equal(format(JSON.parse(text)), text);
});

test('adding a member puts them on the site and closes their seat', () => {
  const src = copy();
  addMember(src, jane);
  const m = json(src, 'members.json').members.find((x) => x.slug === 'jane-doe');
  assert.deepEqual([m.websiteLabel, m.keywords], ['doehoney.example.com', ['honey', 'hives']]);
  assert.ok(!json(src, 'open-professions.json').professions.some((p) => p.name === 'Beekeeper'));
  assert.match(builds(src)('members/jane-doe/index.html'), /Doe Honey/);
});

test('removing a member takes them off every page and opens their seat', () => {
  const src = copy();
  const names = () => json(src, 'open-professions.json').professions.map((p) => p.name);
  const before = names();
  addMember(src, { ...jane, photo: join(SRC, 'assets/img/share.jpg') });
  writeFileSync(join(src, 'content/members/jane-doe.md'), '---\nsample: false\nsource: a test\n---\nHoney.\n');
  removeMember(src, 'jane doe');
  assert.deepEqual(names().sort(), [...before].sort());
  const rest = (list) => list.filter((n) => n !== 'Beekeeper');
  assert.deepEqual(rest(json(src, 'open-professions.json').professions.map((p) => p.name)), rest(before)); // the rest of the list stays in the club's order
  assert.ok(!existsSync(join(src, 'content/members/jane-doe.md')) && !existsSync(join(src, 'assets/img/members/jane-doe.jpg')));
  assert.deepEqual(json(src, 'open-professions.json').professions.find((p) => p.name === 'Beekeeper'), { name: 'Beekeeper', keywords: ['honey', 'hives'], featured: true });
  const page = builds(src);
  assert.match(page('index.html'), /Open seat<\/span><span class="seat-who">Beekeeper/);
  assert.match(page('membership/index.html'), /<li>Beekeeper<\/li>/);
  for (const p of ['index.html', 'members/index.html', 'membership/index.html', 'sitemap.xml']) assert.doesNotMatch(page(p), /jane.doe/i);
});

test('an old page address goes to the member list until the member returns', () => {
  const src = copy();
  const forwards = () => readFileSync(join(src, 'static/_redirects'), 'utf8');
  addMember(src, jane);
  writeFileSync(join(src, 'static/_redirects'), forwards() + '# Removed 2020-01-01\n/members/long-gone/*  /members/  302\n');
  removeMember(src, 'Jane Doe');
  assert.match(forwards(), /\n# Removed \d{4}-\d{2}-\d{2}\n\/members\/jane-doe\/\*  \/members\/  302\n$/);
  assert.doesNotMatch(forwards(), /long-gone/);
  assert.match(forwards(), /\/our-members/);
  addMember(src, jane);
  assert.doesNotMatch(forwards(), /jane-doe/);
});

test('a member with articles or talks is handled without breaking the site', () => {
  const src = copy();
  addMember(src, jane);
  writeFileSync(join(src, 'content/posts/about-honey.md'), '---\ntitle: About honey\ndate: 2026-05-06\nauthor: jane-doe\ncategory: community-family\nexcerpt: Honey, explained.\nsample: true\n---\nBees make it.\n');
  const panels = { ...json(src, 'panels.json') };
  writeFileSync(join(src, 'data/panels.json'), JSON.stringify({ ...panels, panels: [...panels.panels, { slug: 'honey-panel', post: 'about-honey' }] }, null, 2));
  const talks = { ...json(src, 'presenters.json'), upcoming: [{ when: 'May 5, 2027', type: 'member', member: 'jane-doe', who: null, topic: 'Honey', recap: null }], past: [{ when: 'May 6, 2026', type: 'member', member: 'jane-doe', who: null, topic: 'Honey', recap: null }] };
  writeFileSync(join(src, 'data/presenters.json'), JSON.stringify(talks, null, 2));
  const before = readFileSync(join(src, 'data/members.json'), 'utf8');
  assert.throws(() => removeMember(src, 'Jane Doe'), /is the author of: .*panel page.*Nothing was changed/);
  assert.equal(readFileSync(join(src, 'data/members.json'), 'utf8'), before);
  removeMember(src, 'Jane Doe', { articles: 'remove' });
  assert.ok(!json(src, 'panels.json').panels.some((p) => p.slug === 'honey-panel'));
  assert.deepEqual(json(src, 'presenters.json').upcoming, []);
  assert.equal(json(src, 'presenters.json').past[0].who, 'Jane Doe');
  builds(src);
});

test('mistakes are refused and change nothing', () => {
  const src = copy();
  addMember(src, { ...jane, name: 'John Roe' });
  const before = readFileSync(join(src, 'data/members.json'), 'utf8');
  assert.throws(() => addMember(src, { ...jane, category: 'beekeeper' }), /already holds the Beekeeper seat/);
  assert.equal(readFileSync(join(src, 'data/members.json'), 'utf8'), before);
  removeMember(src, 'John Roe');
  const empty = readFileSync(join(src, 'data/members.json'), 'utf8');
  assert.throws(() => addMember(src, { ...jane, town: '' }), /Still needed: town/);
  assert.throws(() => addMember(src, { ...jane, group: 'flowers' }), /"group" must be one of/);
  assert.throws(() => addMember(src, { ...jane, website: 'doehoney' }), /full address/);
  assert.throws(() => removeMember(src, 'Jane Doe'), /No member is called/);
  assert.equal(readFileSync(join(src, 'data/members.json'), 'utf8'), empty);
});
