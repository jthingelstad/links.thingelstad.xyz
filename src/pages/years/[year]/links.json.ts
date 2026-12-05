// Every link saved in one Central year, as /links.json has its rows, newest
// first; /years/links.json lists the parts (src/lib/dataset.ts).
import type { APIRoute, GetStaticPaths } from 'astro';
import { type LinksPart, linksParts } from '../../../lib/dataset';

export const getStaticPaths: GetStaticPaths = () =>
  linksParts().map((part) => ({
    params: { year: String(part.year) },
    props: { part },
  }));

export const GET: APIRoute = ({ props }) =>
  new Response((props as { part: LinksPart }).part.text, {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
