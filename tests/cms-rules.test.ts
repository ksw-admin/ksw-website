// What the CMS lets an editor save must not stop the build: one failed build holds back every later publish
// (2026-12-22). Format slips are refused in the CMS (patterns in src/admin/config.yml), slips across fields are
// settled in the code with a note in the build log.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { clockTime, settleSlots } from '../src/lib/cms-schema.ts';
import { endOf } from '../src/lib/closures.ts';

const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const cfg = parse(read('admin/config.yml').replace('__APPROX_MONTH_OPTIONS__', '[]'));

/** The pattern of a CMS field, by its path of names ("site.social.url"), as Decap applies it: only to a filled field. */
function accepts(path: string): (value: string) => boolean {
  let level: any[] = cfg.collections;
  let field: any;
  for (const name of path.split('.')) {
    field = level.find((f) => f.name === name);
    assert.ok(field, `${path}: ${name} not found`);
    level = field.files ?? field.fields ?? [];
  }
  assert.ok(field.pattern, `${path}: no pattern`);
  return (value) => value === '' || new RegExp(field.pattern[0]).test(value);
}

const SETTINGS = cfg.collections.find((c: any) => c.files?.some((f: any) => f.name === 'site')).name;
const CASES: [path: string, good: string[], bad: string[]][] = [
  ['site.social.url', ['https://www.instagram.com/ksw/'], ['www.instagram.com/ksw', 'https://a b.de']],
  ['site.hall.osm', ['https://www.openstreetmap.org/search?query=x'], ['openstreetmap.org']],
  ['site.credit.url', ['', 'https://example.org/'], ['example.org']],
  ['site.email', ['info@example.org'], ['info@', 'info example.org']],
  ['site.video.youtubeId', ['', 'dQw4w9WgXcQ'], ['https://youtu.be/dQw4w9WgXcQ']],
  ['site.video.src', ['/video/x.mp4'], ['/video/x.mov']],
  ['site.video.captions', ['/video/x.de.vtt'], ['/video/x.srt']],
  ['schedule.slots.id', ['ksw-9-11'], ['KSW 9', 'a/b']],
  ['schedule.slots.from', ['09:00', '23:59'], ['9:00', '24:00', '18:60']],
  ['schedule.slots.to', ['19:30'], ['25:70']],
  ['events.items.time', ['', '10:00'], ['25:70', '10 Uhr']],
  ['events.items.time_to', ['', '16:00'], ['16']],
  ['events.items.link', ['', 'https://example.org/x'], ['example.org']],
];

test('CMS fields refuse values that would stop the build', () => {
  const all = [...CASES.map(([p, g, b]) => [`${SETTINGS}.${p}`, g, b] as const), ['sponsors.link', ['', 'http://example.org/'], ['www.example.org']] as const,
    ['disciplines.galleryImages.link', ['https://www.flickr.com/x'], ['flickr.com/x']] as const];
  for (const [path, good, bad] of all) {
    const ok = accepts(path);
    for (const v of good) assert.equal(ok(v), true, `${path} should accept "${v}"`);
    for (const v of bad) assert.equal(ok(v), false, `${path} should refuse "${v}"`);
  }
});

test('CMS fields accept what is saved today', () => {
  const site = JSON.parse(read('content/site.json'));
  for (const s of site.social) assert.ok(accepts(`${SETTINGS}.site.social.url`)(s.url), s.url);
  for (const [path, value] of [['email', site.email], ['hall.osm', site.hall.osm], ['credit.url', site.credit.url], ['video.src', site.video.src], ['video.captions', site.video.captions]])
    assert.ok(accepts(`${SETTINGS}.site.${path}`)(value), `${path}: ${value}`);
  for (const s of JSON.parse(read('content/schedule.json')).slots)
    for (const key of ['id', 'from', 'to']) assert.ok(accepts(`${SETTINGS}.schedule.slots.${key}`)(s[key]), `${key}: ${s[key]}`);
});

test('times: only real times of day', () => {
  const time = clockTime('x');
  assert.ok(time.safeParse('00:00').success && time.safeParse('23:59').success);
  assert.ok(!time.safeParse('24:00').success && !time.safeParse('25:70').success);
});

test('training groups: slips are settled with a note, never dropped silently', () => {
  const slot = (id: string, from: string, to: string) => ({ id, from, to });
  const { slots, notes } = settleSlots([slot('a', '16:00', '17:00'), slot('a', '17:00', '18:00'), slot('a-2', '18:00', '19:00'), slot('b', '18:00', '17:00')]);
  assert.deepEqual(slots.map((s) => s.id), ['a', 'a-2', 'a-2-2']);
  assert.equal(notes.length, 3);
  assert.match(notes[2], /"b".*weggelassen/);
});

test('closure with "bis" before "von" counts as one day', () => {
  assert.equal(endOf({ from: '2026-12-21', to: '2026-12-01', text: 'x' }), '2026-12-21');
});
