// The Markdown plugins run for real here: articles use these blocks rarely, so a build alone may not touch them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { markdownToHtml } from 'satteri';
import { blockImageSizes, markdownBlocks } from '../src/lib/markdown-blocks.ts';

const render = (markdown: string, lang: 'de' | 'en' = 'de') => {
  const fileURL = pathToFileURL(resolve(`src/content/news/${lang}/x.md`));
  return markdownToHtml(markdown, { fileURL, mdastPlugins: [markdownBlocks], hastPlugins: [blockImageSizes] }).html.trim();
};

test('album tile: description becomes visible text, photo gets the small size', () => {
  const html = render('[![Fotoalbum: Turnier](images/c.jpg)](https://www.flickr.com/photos/x/albums/1)');
  assert.match(html, /^<div class="album-card"><a href="[^"]+" rel="noopener"><img src="images\/c\.jpg" alt="" sizes="144px">/);
  assert.match(html, /<strong>Turnier<\/strong>/);
});

test('video link becomes the player, in the language of the file', () => {
  const link = '[Video: Prüfung](https://youtu.be/dQw4w9WgXcQ)';
  assert.match(render(link), /^<figure class="yt-embed" data-yt="dQw4w9WgXcQ".*Auf YouTube ansehen/s);
  assert.match(render(link, 'en'), /Watch on YouTube/);
});

test('photo row gets sizes, a single photo and a normal linked photo do not', () => {
  assert.equal(render('![a](images/a.jpg) ![b](images/b.jpg)').match(/sizes=/g)?.length, 2);
  assert.doesNotMatch(render('![a](images/a.jpg)'), /sizes=/);
  assert.doesNotMatch(render('[![a](images/a.jpg)](https://example.org/)'), /sizes=|album-card/);
});

test('internal notes are removed', () => {
  assert.equal(render('<!-- Quelle: intern -->\n\nText'), '<p>Text</p>');
});

test('PDF link becomes the download tile, also when the file is missing (no failed build)', () => {
  const html = render('[PDF: Anmeldung](images/gibt-es-nicht.pdf)', 'en');
  assert.match(html, /^<div class="pdf-card"><a href="\/downloads\/news\/gibt-es-nicht\.pdf" download>.*Download PDF<\/span><\/span>/);
});
