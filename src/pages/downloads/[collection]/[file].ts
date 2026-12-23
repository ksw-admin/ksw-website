// /downloads/<collection>/<name>.pdf: the PDFs uploaded in the CMS (stored next to the photos of a collection).
import { readFileSync } from 'node:fs';
import type { APIRoute, GetStaticPaths } from 'astro';

export const getStaticPaths: GetStaticPaths = () =>
  Object.keys(import.meta.glob('/src/content/*/de/images/*.{pdf,PDF}', { query: '?url' })).map((path) => {
    const parts = path.split('/');
    return { params: { collection: parts[3], file: parts.at(-1) }, props: { path } };
  });

export const GET: APIRoute = ({ props }) =>
  new Response(readFileSync(`.${props.path}`), { headers: { 'Content-Type': 'application/pdf' } });
