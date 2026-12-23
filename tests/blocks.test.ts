// Photo blocks in reports: photo row Markdown round trip, album tile detection and label.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { albumLabelHtml, albumLine, albumOfParagraph, fileSize, pdfHtml, pdfLine, pdfOfParagraph, photoRowBlock, photoRowFields, sharedPhotoUrl, type MdNode } from '../src/lib/blocks.ts';

test('photo row: CMS fields -> Markdown -> CMS fields', () => {
  const images = [{ image: 'images/a.jpg', alt: 'Siegerehrung [Kumdo]' }, { image: 'images/b.jpg', alt: '' }];
  const md = photoRowBlock(images);
  assert.equal(md, '<div class="photo-row">\n\n![Siegerehrung  Kumdo](images/a.jpg)\n![](images/b.jpg)\n\n</div>');
  assert.deepEqual(photoRowFields(md), { images: [{ alt: 'Siegerehrung  Kumdo', image: 'images/a.jpg' }, { alt: '', image: 'images/b.jpg' }] });
});

const img = (alt: string): MdNode => ({ type: 'image', url: 'images/c.jpg', alt });
const link = (url: string, ...children: MdNode[]): MdNode => ({ type: 'link', url, children });

test('album: only a lone linked photo described "Fotoalbum: …"', () => {
  const a = albumOfParagraph([link('https://www.flickr.com/photos/x/albums/1', img('Fotoalbum: Turnier Arnsberg'))]);
  assert.equal(a?.title, 'Turnier Arnsberg');
  assert.equal(a?.url, 'https://www.flickr.com/photos/x/albums/1');
  assert.equal(albumOfParagraph([link('https://example.org/', img('Siegerehrung'))]), null); // a normal linked photo
  assert.equal(albumOfParagraph([{ type: 'text', value: 'Siehe ' }, link('https://example.org/', img('Fotoalbum: x'))]), null);
  assert.equal(albumOfParagraph([link('images/c.jpg', img('Fotoalbum: x'))]), null); // must be a web address
});

test('album label: Flickr or elsewhere, both languages, escaped', () => {
  assert.match(albumLabelHtml('A & B', 'https://www.flickr.com/photos/x'), /<strong>A &amp; B<\/strong><span>Alle Fotos auf Flickr<\/span>/);
  assert.match(albumLabelHtml('A', 'https://photos.app.goo.gl/x'), /Alle Fotos im Album/);
  assert.match(albumLabelHtml('A', 'https://flic.kr/s/x', 'en'), /All photos on Flickr/);
  assert.equal(albumLine(' Turnier ', 'images/c.jpg', 'https://flic.kr/s/x '), '[![Fotoalbum: Turnier](images/c.jpg)](https://flic.kr/s/x)');
});

test('photos in an English text come from the German folder', () => {
  assert.equal(sharedPhotoUrl('/x/src/content/news/en/a.md', 'images/a.jpg'), '../de/images/a.jpg');
  assert.equal(sharedPhotoUrl('C:\\x\\news\\en\\a.md', './images/a.jpg'), '../de/images/a.jpg');
  assert.equal(sharedPhotoUrl('/x/src/content/news/de/a.md', 'images/a.jpg'), 'images/a.jpg');
  assert.equal(sharedPhotoUrl('/x/src/content/news/en/a.md', 'https://example.org/images/a.jpg'), 'https://example.org/images/a.jpg');
});

test('PDF: only a lone link "PDF: …" to an uploaded PDF', () => {
  const text = (value: string): MdNode => ({ type: 'text', value });
  assert.equal(pdfLine(' Anmeldung [neu] ', 'images/a.pdf'), '[PDF: Anmeldung  neu](images/a.pdf)');
  assert.deepEqual(pdfOfParagraph([link('images/a.pdf', text('PDF: Anmeldung'))]), { url: 'images/a.pdf', title: 'Anmeldung' });
  assert.equal(pdfOfParagraph([link('images/a.pdf', text('Anmeldung'))]), null); // a normal link stays one
  assert.equal(pdfOfParagraph([text('Hier: '), link('images/a.pdf', text('PDF: Anmeldung'))]), null);
  assert.equal(pdfOfParagraph([link('images/a.docx', text('PDF: Anmeldung'))]), null);
  assert.equal(pdfOfParagraph([link('https://example.org/a.pdf', text('PDF: Anmeldung'))]), null);
});

test('PDF tile: size and label in both languages, escaped', () => {
  assert.equal(fileSize(200), '1 KB');
  assert.equal(fileSize(240_400), '240 KB');
  assert.equal(fileSize(1_240_000), '1,2 MB');
  assert.equal(fileSize(1_240_000, 'en'), '1.2 MB');
  assert.match(pdfHtml('A & B', '/downloads/a.pdf', 240_400), /href="\/downloads\/a\.pdf" download>.*<strong>A &amp; B<\/strong>.*PDF herunterladen.*\(240 KB\)/);
  assert.match(pdfHtml('A', '/downloads/a.pdf', undefined, 'en'), /Download PDF<\/span><\/span>/);
});
