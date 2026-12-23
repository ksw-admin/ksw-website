// Content with language folders ("de/<name>", "en/<name>"): the German entry is the source, the English one only holds
// translated texts. Pure, tested in tests/translations.test.ts.
import type { Lang } from '../i18n/ui';

/** "de/2026-05-31-gürtelprüfung-2026" -> { lang: "de", slug: "2026-05-31-gürtelprüfung-2026" } */
export function splitId(id: string): { lang: Lang; slug: string } {
  const [lang, ...rest] = id.split('/');
  return { lang: lang as Lang, slug: rest.join('/') };
}

/** Every German entry with its English file, if there is one. An English file without a German one is ignored. */
export function withEnglish<T extends { id: string }>(entries: readonly T[]): { slug: string; de: T; en?: T }[] {
  const english = new Map(entries.filter((e) => e.id.startsWith('en/')).map((e) => [splitId(e.id).slug, e]));
  return entries
    .filter((e) => e.id.startsWith('de/'))
    .map((de) => {
      const { slug } = splitId(de.id);
      return { slug, de, en: english.get(slug) };
    });
}
