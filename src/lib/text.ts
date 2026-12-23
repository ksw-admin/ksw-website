// Pure text rules for posts (no Astro imports, so `npm test` can load this file directly).

/** Text for use inside HTML. */
export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Start of a text for lists, cut at a word (site list and CMS preview). */
export const teaser = (s: string) => (s.length > 220 ? s.slice(0, 217).replace(/\s+\S*$/, '') + ' …' : s);

/** Text longer than this (or a Markdown body) gets an own page. Also used by the CMS preview (src/admin/preview.ts). */
export const PAGE_MIN_CHARS = 500;

/**
 * CMS texts carry hard line breaks from the old editor ("bedankt sich bei" / "den Coach").
 * Blank lines separate paragraphs. Inside a paragraph:
 * - a list (3+ lines, all short, like "Platz Leichtkontakt bis 10 Jahre") keeps its line breaks;
 * - otherwise a line break stays after a full sentence (. ! ? :) or after a short heading-like line followed by a
 *   capital letter ("International Open German Championships" / "In Arnsberg"); wrapped lines are joined with a space.
 */
const keepBreak = (prev: string, next: string) => /[.!?:]$/.test(prev) || (prev.length < 45 && /^\p{Lu}/u.test(next));

export function cleanParagraphs(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length >= 3 && lines.every((l) => l.length < 70)) return lines.join('\n');
      return lines.reduce((out, line, i) => (i === 0 ? line : out + (keepBreak(lines[i - 1], line) ? '\n' : ' ') + line), '');
    })
    .filter(Boolean);
}

/**
 * Is a post shown on the website? The CMS switch "Auf der Website anzeigen" (featured) wins;
 * without it, the old site's rule applies: only posts tagged "featured" were shown.
 */
export function isVisible(post: { featured?: boolean; tags?: string[] }): boolean {
  if (post.featured !== undefined) return post.featured;
  return (post.tags ?? []).includes('featured');
}

/** Markdown without HTML comments: internal notes ("Quelle: …") and marks of the old editor. */
const withoutComments = (md: string) => md.replace(/<!--.*?-->/gs, '');

/** True if a Markdown body has real content (HTML comments don't count). */
export const hasRealBody = (body: string | undefined) => withoutComments(body ?? '').trim().length > 0;

/** Markdown answer as plain text (schema.org FAQPage): links keep their text, notes and formatting marks go. */
export const plainAnswer = (md: string) =>
  withoutComments(md)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Does a post get its own detail page?
 * - "page" set in the CMS (ja/nein -> true/false) always wins;
 * - otherwise only posts with a long text (Markdown body, or a description over PAGE_MIN_CHARS).
 */
export function decideHasPage(post: {
  override?: boolean;
  description: string;
  body?: string;
}): boolean {
  if (post.override !== undefined) return post.override;
  return hasRealBody(post.body) || post.description.length > PAGE_MIN_CHARS;
}
