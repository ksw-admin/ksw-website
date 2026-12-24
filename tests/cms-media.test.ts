// CMS uploads must land where the German entry looks for them. Decap resolves a relative media_folder of a NEW entry
// before it adds the language folder (news/images/ instead of news/de/images/): the build then misses the photo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

test('collections with language folders upload into the German images folder (full path)', () => {
  const cfg = parse(readFileSync(new URL('../src/admin/config.yml', import.meta.url), 'utf8').replace('__APPROX_MONTH_OPTIONS__', '[]'));
  assert.equal(cfg.i18n.structure, 'multiple_folders');
  const translated = cfg.collections.filter((c: any) => c.folder && c.i18n && c.media_folder);
  assert.deepEqual(translated.map((c: any) => c.name), ['news', 'disciplines']);
  for (const c of translated) {
    assert.equal(c.media_folder, `/${c.folder}/${cfg.i18n.default_locale}/images`, c.name);
    assert.equal(c.public_folder, 'images', c.name);
  }
});
