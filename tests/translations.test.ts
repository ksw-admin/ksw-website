import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitId, withEnglish } from '../src/lib/translations.ts';

test('language folder and name of an entry', () => {
  assert.deepEqual(splitId('de/2026-05-31-gürtelprüfung-2026'), { lang: 'de', slug: '2026-05-31-gürtelprüfung-2026' });
});

test('German entries with their English file; an English file alone is ignored', () => {
  const [a, b, aEn, x] = [{ id: 'de/a' }, { id: 'de/b' }, { id: 'en/a' }, { id: 'en/x' }];
  assert.deepEqual(withEnglish([a, aEn, b, x]), [{ slug: 'a', de: a, en: aEn }, { slug: 'b', de: b, en: undefined }]);
});
