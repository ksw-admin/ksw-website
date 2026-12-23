// Markdown plugin for Astro's Sätteri processor (astro.config.mjs): turns special paragraphs into site blocks.
// - a lone YouTube link: the click-to-load player (src/lib/youtube.ts);
// - a lone linked photo described "Fotoalbum: …": an album tile (src/lib/blocks.ts).
// - HTML comments (internal notes, marks of the old editor) stay in the source file and never reach the page;
// - photos in an English text come from the German entry's images folder (src/lib/blocks.ts, sharedPhotoUrl).
// Logic is in those pure modules and tested in tests/youtube.test.ts and tests/blocks.test.ts.
import { fileURLToPath } from 'node:url';
import { defineHastPlugin, defineMdastPlugin, type HastNode } from 'satteri';
import { ALBUM_SIZES, albumLabelHtml, albumOfParagraph, PHOTO_ROW_SIZES, sharedPhotoUrl } from './blocks.ts';
import { langOfPath, videoHtml, videoOfParagraph } from './youtube.ts';

export const markdownBlocks = defineMdastPlugin({
  name: 'ksw-markdown-blocks',
  html(node, ctx) {
    if (/^\s*<!--(?:(?!-->).)*-->\s*$/s.test(node.value)) ctx.removeNode(node);
  },
  image(node, ctx) {
    const url = ctx.fileURL ? sharedPhotoUrl(fileURLToPath(ctx.fileURL), node.url) : node.url;
    if (url !== node.url) ctx.setField(node, 'url', url);
  },
  paragraph(node, ctx) {
    const lang = ctx.fileURL ? langOfPath(fileURLToPath(ctx.fileURL)) : 'de';
    const video = videoOfParagraph(node.children);
    if (video) {
      ctx.replaceNode(node, { type: 'html', value: videoHtml(video.id, video.title, lang) });
      return;
    }
    const album = albumOfParagraph(node.children);
    const link = node.children.find((c) => c.type === 'link');
    const image = link?.children.find((c) => c.type === 'image');
    if (album && link && image) {
      // The tile: the paragraph becomes <div class="album-card">, the photo's description moves into visible text.
      ctx.setField(node, 'data', { hName: 'div', hProperties: { className: ['album-card'] } });
      ctx.setField(link, 'data', { hProperties: { rel: 'noopener' } });
      ctx.setField(image, 'alt', '');
      ctx.appendChild(link, { type: 'html', value: albumLabelHtml(album.title, album.url, lang) });
    }
  },
});

const isTag = (n: Readonly<HastNode> | undefined, tag: string) => n?.type === 'element' && n.tagName === tag;
const isAlbumCard = (n: Readonly<HastNode> | undefined) =>
  n?.type === 'element' && Array.isArray(n.properties.className) && n.properties.className.includes('album-card');

/**
 * Display sizes for photos in the blocks, so the browser loads a small version (image.layout in astro.config.mjs
 * gives Markdown photos several versions; without this it assumes full screen width). Runs before Astro's own
 * image step, which keeps a given `sizes`.
 * - photo row: a paragraph of two or more photos and nothing else;
 * - album tile: the photo inside div.album-card.
 */
export const blockImageSizes = defineHastPlugin({
  name: 'ksw-block-image-sizes',
  element: [
    {
      filter: ['img'],
      visit(node, ctx) {
        const parent = ctx.parent(node);
        if (isTag(parent, 'a') && isAlbumCard(ctx.parent(parent))) {
          ctx.setProperty(node, 'sizes', ALBUM_SIZES);
          return;
        }
        const kids = parent.children.filter((c) => !(c.type === 'text' && !c.value.trim()));
        if (isTag(parent, 'p') && kids.length >= 2 && kids.every((c) => isTag(c, 'img'))) {
          ctx.setProperty(node, 'sizes', PHOTO_ROW_SIZES);
        }
      },
    },
  ],
});
