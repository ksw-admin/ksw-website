// Closures from the CMS (src/content/closures.json), only those not over yet at build time.
// Read directly (not a content collection): an empty list is the normal state, and Astro would warn about an empty
// collection on every page. A broken entry fails the build with the message below;
// "bis" before "von" does not (the CMS cannot prevent it): it counts as one day, with a note in the build log.
import { z } from 'astro/zod';
import { isoDate, opt } from './cms-schema';
import raw from '../content/closures.json';
import { inFeed, isCurrent, type Closure } from './closures';
import { todayInGermany } from './dates';
import { DISCIPLINE_SLUGS } from './discipline-slugs';

const date = isoDate();
const Closures = z.object({
  items: z
    .array(
      z.object({
        from: date,
        to: opt(date),
        text: z.string().min(1),
        text_en: opt(z.string()),
        groups: opt(z.enum(['alle', ...DISCIPLINE_SLUGS])),
        announce: opt(z.number().int().min(0, 'Vorher anzeigen: mindestens 0 Tage').max(365, 'Vorher anzeigen: höchstens 365 Tage')),
      }),
    )
    .default([]),
});

const all: Closure[] = Closures.parse(raw).items;
for (const c of all) if (c.to && c.to < c.from) console.warn(`[closures] "${c.text}": "Bis" (${c.to}) liegt vor "Von" (${c.from}), gilt nur für einen Tag`);

export async function getClosures(): Promise<Closure[]> {
  const today = todayInGermany();
  return all.filter((c) => isCurrent(c, today)).sort((a, b) => a.from.localeCompare(b.from));
}

/** For the calendar feeds: also the closures of the last year, so past cancelled sessions stay cancelled. */
export async function getFeedClosures(): Promise<Closure[]> {
  const today = todayInGermany();
  return all.filter((c) => inFeed(c, today)).sort((a, b) => a.from.localeCompare(b.from));
}
