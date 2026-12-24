// FAQ in a language: German entries are the source (order, which questions exist), English text overlaid per entry
// once it has a question. Untranslated answers show in German (marked with lang="de").
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';
import type { DisciplineSlug } from './discipline-slugs';
import { site } from './site';
import { withEnglish } from './translations';

type Entry = CollectionEntry<'faq'>;

export type Faq = {
  slug: string;
  question: string;
  questionLang: Lang;
  /** Entry whose answer (Markdown body) is shown. */
  answerEntry: Entry;
  answerLang: Lang;
  /** Discipline pages that also show this question (German entry's show_on). */
  showOn: DisciplineSlug[];
};

export async function getFaq(lang: Lang): Promise<Faq[]> {
  return withEnglish(await getCollection('faq'))
    .filter(({ de }) => de.data.requires !== 'calendar' || site.calendar)
    .map(({ slug, de, en: translation }) => {
      if (!de.data.question?.trim()) throw new Error(`${de.filePath}: German FAQ entry needs a question.`);
      if (!de.body?.trim()) throw new Error(`${de.filePath}: German FAQ entry needs an answer.`);
      const en = lang === 'en' ? translation : undefined;
      const q = en?.data.question?.trim();
      const answer = en?.body?.trim() ? en : de;
      return {
        slug,
        order: de.data.order ?? 999,
        question: q || de.data.question!.trim(),
        questionLang: q ? lang : 'de',
        answerEntry: answer,
        answerLang: answer === de ? 'de' : lang,
        showOn: de.data.show_on,
      } as Faq & { order: number };
    })
    .sort((a, b) => a.order - b.order || a.question.localeCompare(b.question, 'de'));
}
