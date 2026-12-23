// Small schema helpers for data written by the CMS (Decap), shared by the content collections
// (src/content.config.ts) and the JSON files read directly (closures-data.ts, events-data.ts).
import { z } from 'astro/zod';

/** Optional field: Decap writes "" or null for an empty one; treat both as "not set". */
export const opt = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());

/** A time of day as HH:MM, 00:00 to 23:59 (same rule as the CMS fields in src/admin/config.yml). */
export const clockTime = (message: string) => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, message);

/**
 * Training groups as saved in the CMS (schedule.json), settling what it cannot prevent (no rules across fields or
 * entries), so one slip does not stop every publish. Each case gives a note for the build log.
 * - "Bis" not after "Von": the group is left out;
 * - the same "Kennung" twice: the later group gets a number added (Astro would silently drop one of them).
 */
export function settleSlots<T extends { id: string; from: string; to: string }>(slots: T[]): { slots: T[]; notes: string[] } {
  const notes: string[] = [];
  const ids = new Set<string>();
  const out: T[] = [];
  for (const s of slots) {
    if (s.to <= s.from) {
      notes.push(`Gruppe "${s.id}": "Bis" (${s.to}) liegt nicht nach "Von" (${s.from}), weggelassen`);
      continue;
    }
    let id = s.id;
    for (let n = 2; ids.has(id); n++) id = `${s.id}-${n}`;
    if (id !== s.id) notes.push(`Kennung "${s.id}" doppelt vergeben, die zweite Gruppe heißt jetzt "${id}"`);
    ids.add(id);
    out.push({ ...s, id });
  }
  return { slots: out, notes };
}

/** A date as YYYY-MM-DD; `context` starts the build error (e.g. "Termine"), so the editor knows where to look. */
export const isoDate = (context?: string) =>
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${context ? `${context}: ` : ''}Datum als JJJJ-MM-TT`);
