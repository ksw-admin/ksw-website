// Photo and PDF blocks in Markdown reports (CMS editor components in src/admin/preview.ts). Pure functions.
//
// Fotoreihe (2 to 4 photos side by side), plain Markdown inside an HTML wrapper, so Astro still optimizes the photos:
//   <div class="photo-row">
//
//   ![Siegerehrung](images/a.jpg)
//   ![Team](images/b.jpg)
//
//   </div>
// Styles: global.css .photo-row. No plugin needed.
//
// Fotoalbum (tile linking to an album, like the gallery on the discipline pages), a linked photo on its own line:
//   [![Fotoalbum: New Generation Turnier](images/cover.jpg)](https://www.flickr.com/photos/…)
// The Markdown plugin (src/lib/markdown-blocks.ts) turns it into the tile; without it, it is just a clickable photo.
//
// PDF to download, a link on its own line:
//   [PDF: Anmeldung](images/anmeldung.pdf)
// The CMS uploads it next to the photos (Decap ignores a folder set inside a block); src/pages/downloads/ publishes it.

import { escapeHtml } from './text.ts';

/** The part of a Markdown (mdast) node the block detection reads. */
export type MdNode = { type: string; url?: string; alt?: string | null; value?: string; children?: readonly MdNode[] };
type Node = MdNode;

const ALBUM = /^\s*Fotoalbum:\s*/i;

/** A paragraph that is only a link around one photo whose description starts with "Fotoalbum:". */
export function albumOfParagraph(children: readonly Node[]): { url: string; title: string } | null {
  const parts = children.filter((c) => !(c.type === 'text' && !c.value?.trim()));
  const link = parts.length === 1 && parts[0].type === 'link' ? parts[0] : null;
  const inner = (link?.children ?? []).filter((c) => !(c.type === 'text' && !c.value?.trim()));
  const image = inner.length === 1 && inner[0].type === 'image' ? inner[0] : null;
  if (!link?.url || !image || !ALBUM.test(image.alt ?? '') || !/^https?:\/\//.test(link.url)) return null;
  return { url: link.url, title: (image.alt ?? '').replace(ALBUM, '').trim() || 'Fotoalbum' };
}

/** Text under the album photo: title, and where the album is ("auf Flickr" when it is Flickr). */
export function albumLabelHtml(title: string, url: string, lang: 'de' | 'en' = 'de'): string {
  const flickr = /(^|\.)flickr\.com$/.test(new URL(url).hostname) || /flic\.kr$/.test(new URL(url).hostname);
  const where = lang === 'de' ? (flickr ? 'Alle Fotos auf Flickr' : 'Alle Fotos im Album') : flickr ? 'All photos on Flickr' : 'All photos in the album';
  return `<span class="album-text"><strong>${escapeHtml(title)}</strong><span>${where}</span></span>`;
}

/** The Markdown the CMS writes for a photo row (photos one per line, inside the wrapper). */
export function photoRowBlock(images: { image?: string; alt?: string }[]): string {
  const lines = images.filter((i) => i.image).map((i) => `![${(i.alt ?? '').replace(/[[\]\n]/g, ' ').trim()}](${i.image})`);
  return `<div class="photo-row">\n\n${lines.join('\n')}\n\n</div>`;
}

/** Back from the stored Markdown to the CMS fields. */
export function photoRowFields(inner: string): { images: { image: string; alt: string }[] } {
  return { images: [...inner.matchAll(/!\[([^\]\n]*)\]\(([^)\s]+)\)/g)].map((m) => ({ alt: m[1], image: m[2] })) };
}

/** The Markdown the CMS writes for an album tile. */
export const albumLine = (title: string, image: string, url: string) =>
  `[![Fotoalbum: ${title.replace(/[[\]\n]/g, ' ').trim()}](${image})](${url.trim()})`;

/** The Markdown the CMS writes for a PDF. */
export const pdfLine = (title: string, file: string) => `[PDF: ${title.replace(/[[\]\n]/g, ' ').trim()}](${file.trim()})`;

/** A paragraph that is only a link "PDF: …" to an uploaded PDF. */
export function pdfOfParagraph(children: readonly Node[]): { url: string; title: string } | null {
  const parts = children.filter((c) => !(c.type === 'text' && !c.value?.trim()));
  const link = parts.length === 1 && parts[0].type === 'link' ? parts[0] : null;
  const text = (link?.children ?? []).map((c) => c.value ?? '').join('');
  if (!link?.url || !/^images\/[^/]+\.pdf$/i.test(link.url) || !/^\s*PDF:/.test(text)) return null;
  return { url: link.url, title: text.replace(/^\s*PDF:\s*/, '').trim() || 'PDF' };
}

/** File size as people read it: "240 KB", "1,2 MB". */
export function fileSize(bytes: number, lang: 'de' | 'en' = 'de'): string {
  const mb = bytes / 1_000_000;
  return mb < 1 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${mb.toLocaleString(lang, { maximumFractionDigits: 1 })} MB`;
}

/** Download tile: title, "PDF herunterladen" and the size, when known. */
export function pdfHtml(title: string, url: string, bytes?: number, lang: 'de' | 'en' = 'de'): string {
  const label = lang === 'de' ? 'PDF herunterladen' : 'Download PDF';
  return (
    `<div class="pdf-card"><a href="${escapeHtml(url)}" download>` +
    `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg>` +
    `<span><strong>${escapeHtml(title)}</strong> <span class="pdf-label">${label}</span>${bytes ? ` <small>(${fileSize(bytes, lang)})</small>` : ''}</span></a></div>`
  );
}

/** Display sizes for the browser to pick a photo version (global.css: .photo-row, .album-card). */
export const PHOTO_ROW_SIZES = '(max-width: 600px) 50vw, 260px';
export const ALBUM_SIZES = '144px';

/**
 * Photos belong to the post, not to a language: they are stored once, next to the German entry. The CMS writes
 * "images/<file>" in both languages, so in an English text that means the German folder.
 */
export const sharedPhotoUrl = (file: string, url: string) =>
  /[\\/]en[\\/][^\\/]+\.md$/.test(file) ? url.replace(/^(?:\.\/)?images\//, '../de/images/') : url;
