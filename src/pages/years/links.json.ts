// The index of the collection in parts (src/lib/dataset.ts): one entry per
// Central year, newest first, with each part's address, count, size, first
// and last save and sha256.
import type { APIRoute } from 'astro';
import { linksIndexDocument } from '../../lib/dataset';

export const GET: APIRoute = () =>
  new Response(linksIndexDocument(), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
