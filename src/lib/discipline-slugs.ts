// The two disciplines, as named in the CMS data and in the page addresses (/category/<slug>/).
export const DISCIPLINE_SLUGS = ['kuksoolwon', 'taichi'] as const;
export type DisciplineSlug = (typeof DISCIPLINE_SLUGS)[number];
