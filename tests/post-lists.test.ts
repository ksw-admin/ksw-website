import test from 'node:test';
import assert from 'node:assert/strict';
import { byYear, readNext } from '../src/lib/post-lists.ts';

const post = (slug: string, date: string, kind?: string, page = true, gold = 0) => ({
  slug,
  date: new Date(date + 'T12:00:00'),
  href: page ? `/articles/${slug}/` : undefined,
  entry: { data: { kind, medals: gold ? { gold, silver: 1 } : undefined } },
});
const posts = [
  post('a', '2026-12-01', 'Turnier', true, 2),
  post('b', '2026-05-01', 'Verein'),
  post('c', '2026-01-01', 'Turnier', false, 3),
  post('d', '2025-12-31', 'Turnier'),
  post('e', '2024-02-01'),
];
const slugs = (list: { slug: string }[]) => list.map((p) => p.slug).join('');

test('years: order kept, medals added up, missing values count as 0', () => {
  const years = byYear(posts);
  assert.deepEqual(years.map((y) => [y.year, slugs(y.posts)]), [[2026, 'abc'], [2025, 'd'], [2024, 'e']]);
  assert.deepEqual(years[0].medals, { gold: 5, silver: 2, bronze: 0, other: 0 });
  assert.deepEqual(years[2].medals, { gold: 0, silver: 0, bronze: 0, other: 0 });
});

test('read next: same kind first, only posts with a page, never the post itself', () => {
  assert.equal(slugs(readNext(posts, posts[0])), 'dbe');
  assert.equal(slugs(readNext(posts, posts[3], 2)), 'ab');
  assert.equal(slugs(readNext(posts, posts[4])), 'abd'); // no kind: simply the newest
  assert.equal(slugs(readNext([posts[0]], posts[0])), '');
});
