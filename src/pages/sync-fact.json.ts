import type { APIRoute } from 'astro';
import {
  bookmarkCaptureIds,
  bookmarkStars,
  importedChange,
  issues,
  links,
} from '../lib/data';
import { builtAt } from '../lib/dataset';
import { syncFact } from '../lib/sync-fact';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      syncFact({
        importedChange,
        issues,
        links,
        generated: builtAt,
        stars: bookmarkStars,
        captures: bookmarkCaptureIds,
      }),
    ) + '\n',
    { headers: { 'content-type': 'application/json; charset=utf-8' } },
  );
