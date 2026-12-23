## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Site rules

- **Notices get `data-nosnippet`.** Any text injected on many pages that is not the page's own content (closure banner, beta banner, language note, announcements, cookie or status bars) goes inside a `<div data-nosnippet>` (or `span`/`section`; Google ignores the attribute on `aside`, `p` and others). Reason: in Nov 2026 Google showed the sitelink of `/category/kuksoolwon/` as "Fällt aus", the text of the closure banner. `tests/nosnippet.test.ts` enforces this for everything `Base.astro` renders before `<main>`. For a notice placed elsewhere, add it to that test.
- **Translated texts.** An interface text used in more than one place goes into `src/i18n/ui.ts` (`t('key')`). A text used once stays in its component (`de ? '…' : '…'`). Look in `ui.ts` for the text before writing it again. Exception: `src/lib/youtube.ts` keeps its own texts, because it is bundled into the CMS script.
- **Language links.** Build an internal link with `localePath('/path/', lang)` from `src/i18n/ui.ts`; do not put `/en` in front by hand (the fixed `alternate` pair of a single page may be written out).
- **`astro build --force` stays.** Netlify keeps Astro's content cache between builds; without `--force`, a change to a Markdown block (`src/lib/blocks.ts`, `markdown-blocks.ts`) does not reach articles whose text did not change (2026-12-23).

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
