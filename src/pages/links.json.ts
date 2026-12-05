// The index of the collection in parts, the same document as
// /years/links.json (src/lib/dataset.ts). Until December 2026 this address
// held every link in one file; anyone who still fetches it finds the parts.
import type { APIRoute } from 'astro';
import { linksIndexDocument } from '../lib/dataset';

export const GET: APIRoute = () =>
  new Response(linksIndexDocument(), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
