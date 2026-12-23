// How posts are grouped and picked for lists. Pure functions (no Astro imports), tested in tests/post-lists.test.ts.
type Medals = { gold: number; silver: number; bronze: number; other: number };
type ListPost = { slug: string; date: Date; href?: string; entry: { data: { kind?: string; medals?: Partial<Medals> } } };

/** Kinds for the filter on the list page, in this order; `key` is the value in the address (?kind=turnier). */
export const POST_KINDS = [
  { key: 'turnier', kind: 'Turnier', de: 'Turniere', en: 'Tournaments' },
  { key: 'pruefung', kind: 'Prüfung', de: 'Prüfungen', en: 'Gradings' },
  { key: 'seminar', kind: 'Seminar', de: 'Seminare', en: 'Seminars' },
  { key: 'verein', kind: 'Verein', de: 'Verein', en: 'Club' },
] as const;

/** Posts by calendar year with the year's medals added up. Keeps the given order (newest first). */
export function byYear<T extends ListPost>(posts: T[]): { year: number; posts: T[]; medals: Medals }[] {
  const years = new Map<number, T[]>();
  for (const p of posts) {
    const year = p.date.getFullYear();
    years.set(year, [...(years.get(year) ?? []), p]);
  }
  return [...years].map(([year, list]) => {
    const sum = (key: keyof Medals) => list.reduce((n, p) => n + (p.entry.data.medals?.[key] ?? 0), 0);
    return { year, posts: list, medals: { gold: sum('gold'), silver: sum('silver'), bronze: sum('bronze'), other: sum('other') } };
  });
}

/** Posts to read next: only ones with an own page, the same kind first, else in the given order (newest first). */
export function readNext<T extends ListPost>(posts: T[], current: T, count = 3): T[] {
  const others = posts.filter((p) => p.href && p.slug !== current.slug);
  const kind = current.entry.data.kind;
  const same = others.filter((p) => kind && p.entry.data.kind === kind);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, count);
}
