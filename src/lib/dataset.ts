// The whole public dataset as files (DIRECTION.md, "If Pinboard went away"
// and "The Librarian"): the collection in parts with its index (/links.json
// and /years/links.json), /hosts.json and /issues.json, and the
// doorway for language models, /llms.txt (https://llmstxt.org), with every
// record in a file per year, /years/<yyyy>/llms.txt. Every URL comes from
// data.ts.
//
// A part keeps each record exactly as data/links/<yyyy>.json has it,
// Pinboard's fields in Pinboard's order, plus its permalink, so the site is a
// lossless, Pinboard-shaped copy of every public bookmark. Then its kind
// (kinds.ts), for the Librarian, after the Pinboard fields so they never move.
import { createHash } from 'node:crypto';
import {
  type Link,
  type MirrorLink,
  aboutPath,
  absolute,
  appearances,
  counts,
  datasetPath,
  dateLabel,
  feedPath,
  hostPath,
  hosts,
  issueLabel,
  issuePath,
  issues,
  issueTitle,
  kindPath,
  kinds,
  kindsPath,
  linkJsonPath,
  linkMarkdownPath,
  linkPath,
  links,
  linksIndexPath,
  linksByKind,
  mcpPath,
  THINGELSTAD_MCP,
  newest,
  newestPath,
  number,
  plural,
  site,
  yearLinksPath,
  yearLlmsPath,
  years,
} from './data.ts';
import { FEED_SIZE } from './feeds.ts';
import { kindWords } from './kinds.ts';

// Pinboard's fields, in the order the mirror writes them (docs/DATA.md).
const mirrorFields: (keyof MirrorLink)[] = [
  'id',
  'hash',
  'url',
  'title',
  'note',
  'saved',
  'tags',
  'toread',
  'meta',
];

// A JSON object with one row of its list per line: valid JSON that greps,
// diffs and streams well at sixteen thousand rows.
function rowsDocument(
  head: Record<string, unknown>,
  key: string,
  rows: unknown[],
) {
  const opening = JSON.stringify(head).slice(0, -1);
  const body = rows.map((row) => JSON.stringify(row)).join(',\n');
  return `${opening},${JSON.stringify(key)}:[\n${body}\n]}\n`;
}

// One build time for the three files (and /sync-fact.json's links.generated).
export const builtAt = new Date().toISOString();
const envelope = (generated: string, count: number) => ({
  site,
  generated,
  count,
});

// One link's row in a part: Pinboard's fields, then the permalink and kind.
export const linkRow = (link: Link) => ({
  ...Object.fromEntries(mirrorFields.map((field) => [field, link[field]])),
  permalink: absolute(linkPath(link.id)),
  kind: link.kind,
});

// The collection in parts (Jamie, 2026-12-05: "I think links.json should be
// split into multiples files with an index. It is too much data."). One part
// a Central year, /years/<yyyy>/links.json, holding that year's rows newest
// first; and the index, /years/links.json and /links.json alike, listing the
// parts newest year first, so the parts read in the index's order are every
// link newest first, as /links.json held them in one file until the swap. A part carries no build time, so its
// bytes, and the sha256 the index gives for it, change only when its links
// do: a reader keeps the hashes it last read and fetches only the parts whose
// hash moved. Measured 2026-12-05, the largest part (2008) is under 1 MB and
// /links.json was 11.2 MB, past the 10 MB CloudFront compresses.
export const LINKS_INDEX_VERSION = 2;

export interface LinksPart {
  year: number;
  path: string;
  links: Link[]; // newest first
  text: string;
  bytes: number;
  sha256: string;
}

let parts: LinksPart[] | undefined;
export function linksParts(): LinksPart[] {
  parts ??= [...years].reverse().map((year) => {
    const list = newest.filter((link) => link.year === year);
    const text = rowsDocument(
      { version: LINKS_INDEX_VERSION, site, year, count: list.length },
      'links',
      list.map(linkRow),
    );
    return {
      year,
      path: yearLinksPath(year),
      links: list,
      text,
      bytes: Buffer.byteLength(text),
      sha256: createHash('sha256').update(text).digest('hex'),
    };
  });
  return parts;
}

export function linksIndex(generated = builtAt) {
  const list = linksParts();
  return {
    version: LINKS_INDEX_VERSION,
    site,
    generated,
    count: newest.length,
    first_saved: counts.first ?? null,
    last_saved: counts.last ?? null,
    about:
      'Every public link in parts, one per Central year saved, newest year first. Each part is {version, site, year, count, links}, its links newest first, each with the saved fields (id, hash, url, title, note, saved, tags, toread, meta), then permalink and kind. Until December 2026 /links.json held every link in one file; it is this index now. Read the parts in this order for every link newest first; keep each sha256 and fetch only the parts whose hash changed.',
    parts: list.map((part) => ({
      year: part.year,
      url: absolute(part.path),
      count: part.links.length,
      bytes: part.bytes,
      first_saved: part.links.at(-1)?.saved ?? null,
      last_saved: part.links[0]?.saved ?? null,
      sha256: part.sha256,
    })),
  };
}

export const linksIndexDocument = (generated = builtAt) =>
  `${JSON.stringify(linksIndex(generated), null, 2)}\n`;

// Most links first, as /hosts/ lists them.
export function hostsDocument(generated = builtAt) {
  const rows = hosts.map((host) => ({
    host: host.host,
    count: host.count,
    first: host.first,
    last: host.last,
    url: absolute(hostPath(host.host)),
  }));
  return rowsDocument(envelope(generated, rows.length), 'hosts', rows);
}

// The join, as data/derived/issues.json has it, with `page` for the issue's
// page here and `permalink` for each link that was saved (null when the issue
// link is not in Pinboard). `url` stays the issue on weekly.thingelstad.com.
export function issuesDocument(generated = builtAt) {
  const rows = issues.map((issue) => ({
    number: issue.number,
    slug: issue.slug,
    title: issue.title,
    subject: issue.subject,
    date: issue.date,
    url: issue.url,
    page: absolute(issuePath(issue)),
    links: issue.links.map((row) => ({
      ...row,
      permalink: row.id ? absolute(linkPath(row.id)) : null,
    })),
  }));
  return rowsDocument(
    {
      ...envelope(generated, rows.length),
      source: 'weekly.thingelstad.com archive front matter',
    },
    'issues',
    rows,
  );
}

const span = () =>
  `${dateLabel(counts.first ?? '')} to ${dateLabel(counts.last ?? '')}`;

// Every record for language models, in a file per year: the year's links
// newest first, each a few lines (title, URL, date and host, tags, the Weekly
// Thing issues it was in, its permalink) and then the note in full. The
// connections a twin lists (same host, same week) are left out; the twin at
// /links/<id>.md has them. Measured 2026-10-23, the largest year (2008) is
// 0.8 MB and all of them 10.6 MB; npm run validate:site fails a year past
// 4 MB, the size at which a year would be split by month instead.
export interface LlmsYear {
  year: number;
  path: string;
  links: Link[]; // newest first
  text: string;
  bytes: number;
}

const EXCERPT = "From the page (quoted, not Jamie's words):";
const AGENT =
  "From an agent that works Jamie's reading queue (a summary, not Jamie's words):";

export function llmsRecord(link: Link) {
  const lines = [
    `## ${link.title.trim() || link.url}`,
    '',
    `- <${link.url}>`,
    `- Saved ${dateLabel(link.saved)}, ${link.host}`,
  ];
  if (link.tags.length) lines.push(`- Tags: ${link.tags.join(', ')}`);
  for (const a of appearances.get(link.id) ?? [])
    lines.push(
      `- In [${issueLabel(a.issue)}: ${issueTitle(a.issue)}](${a.issue.url})${a.section ? `, ${a.section}` : ''}`,
    );
  lines.push(`- Record: ${absolute(linkPath(link.id))}`);
  if (link.hasNote) {
    lines.push('');
    if (link.voice === 'excerpt') lines.push(EXCERPT, '');
    else if (link.voice === 'agent') lines.push(AGENT, '');
    lines.push(link.note.trim());
  }
  return `${lines.join('\n')}\n`;
}

export function llmsYearText(year: number, list: Link[]) {
  const header = [
    `# Linking Things: ${year}`,
    '',
    `> The ${plural(list.length, 'link')} Jamie Thingelstad saved in ${year}, newest first. Each record gives its URL, the date saved (US Central) and host, its tags, the Weekly Thing issues it was in, its permalink, and then the note in full. The record's Markdown twin, \`/links/<id>.md\`, adds its connections. Every year is listed in [llms.txt](${absolute(datasetPath.llms)}).`,
    '',
  ].join('\n');
  return `${header}\n${list.map(llmsRecord).join('\n')}`;
}

// Built once, newest year first: llms.txt states each file's size.
let built: LlmsYear[] | undefined;
export function llmsYears(): LlmsYear[] {
  built ??= [...years].reverse().map((year) => {
    const list = newest.filter((link) => link.year === year);
    const text = llmsYearText(year, list);
    return {
      year,
      path: yearLlmsPath(year),
      links: list,
      text,
      bytes: Buffer.byteLength(text),
    };
  });
  return built;
}

export const sizeLabel = (bytes: number) =>
  bytes >= 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1e3))} KB`;

// The shape llmstxt.org's reference parser (llms-txt, parse_llms_file) reads:
// prose only above the first `##`; under each heading, every non-empty line is
// one `- [name](url): notes` item with one link, and no "[" or "]" in a name.
// A line without a link breaks the whole parse, and a second link on a line is
// dropped. npm run validate:site fails a built llms.txt that strays from it.
export function llmsTxt() {
  const a = absolute;
  const example = links[0];
  const files = llmsYears().map(
    (file) =>
      `- [${file.year}](${a(file.path)}): ${plural(file.links.length, 'link')}, ${sizeLabel(file.bytes)}`,
  );
  const kindPages = kinds.map(
    (kind) =>
      `- [${kindWords[kind].title}](${a(kindPath(kind))}): ${plural(linksByKind.get(kind)?.length ?? 0, 'link')} of this kind`,
  );
  return `${[
    '# Linking Things',
    '',
    `> Every public link Jamie Thingelstad has saved since 2005, as a static database: ${number(counts.links)} links from ${number(counts.hosts)} hosts, ${span()}, one page per link and what connects them. Times are US Central.`,
    '',
    "Each link's record is at `/links/<id>/`, where `<id>` is the first 12 hex characters of the md5 of the URL exactly as saved, so anyone can compute it from a URL; a 404 means the link was never saved or is not public. Every record has a JSON twin at `/links/<id>.json` and a Markdown twin at `/links/<id>.md`. Notes from 2007 to 2016 are mostly excerpts from the page, not Jamie's words; the JSON twin carries that label as `voice`, and the files below mark each such note. A note an agent wrote for Jamie's reading queue is labelled `agent` the same way.",
    '',
    'The year files under "Every record, by year" each hold the links saved that year, newest first: title, URL, date and host, tags, the Weekly Thing issues, the permalink, and the note in full. Newest year first.',
    '',
    '## Data',
    '',
    `- [Every link, in parts](${a(linksIndexPath)}): the index of the collection as JSON in parts, one a year, ${number(counts.links)} public links; each part holds a year's links newest first with every field as saved (id, hash, url, title, note, saved, tags, toread, meta), then the permalink and the kind, and the index gives each part's address, count, size, first and last save and sha256. The way to read the whole collection`,
    `- [Every link](${a(datasetPath.links)}): the same index, at the address that held every link in one file until December 2026`,
    `- [Hosts](${a(datasetPath.hosts)}): every host with its number of links, the first and latest saved, and its page`,
    `- [Weekly Thing issues](${a(datasetPath.issues)}): the links each of ${number(counts.issues)} issues of The Weekly Thing carried, joined to the saved links`,
    `- [JSON Feed](${a(feedPath('json'))}): the newest ${FEED_SIZE} links; every host page and every kind page has its own at \`feed.json\` under its path, as in \`/hosts/<host>/feed.json\` and \`/kinds/video/feed.json\``,
    `- [RSS](${a(feedPath('rss'))}): the same newest ${FEED_SIZE} links; every host page and every kind page has its own at \`feed.xml\` under its path, as in \`/hosts/<host>/feed.xml\` and \`/kinds/video/feed.xml\``,
    `- [SQLite database](${a(datasetPath.db)}): the same public data in one file, with tables \`links\`, \`hosts\`, \`issues\`, \`appearances\`, \`host_facts\`, \`wayback\`, \`facts\` and \`meta\``,
    '',
    '## Every record, by year',
    '',
    ...files,
    '',
    '## Records',
    '',
    `- [The first link saved](${a(linkPath(example.id))}): the shape of every record`,
    `- [The first link saved, as JSON](${a(linkJsonPath(example.id))}): its JSON twin`,
    `- [The first link saved, as Markdown](${a(linkMarkdownPath(example.id))}): its Markdown twin`,
    '',
    '## Agents',
    '',
    `- [thingelstad.com MCP](${a(mcpPath)}): every link here is in the thingelstad.com MCP at ${THINGELSTAD_MCP}, as tools for an agent beside Jamie's blog, newsletter and podcast, with its own sign-in for Weekly Thing subscribers; a call reads saved links when it names \`source_kind: link\`, and a link's id there is \`link-\` and its twelve characters here; \`get_source\` takes that id, the link's page here or the saved page's own address. This page replaces the Linking Things MCP, retired 2026-12-05`,
    '',
    '## Pages',
    '',
    `- [Home](${a('/')}): a search box and the number of links in the index`,
    `- [Search](${a('/search/')}): full-text search over titles, notes and hosts, with \`site:\`, \`year:\`, \`wt:\` and \`kind:\``,
    `- [Newest](${a(newestPath)}): the ${FEED_SIZE} links saved most recently`,
    `- [Years](${a('/years/')}): the links saved each year, by month`,
    `- [Issues](${a('/issues/')}): every Weekly Thing issue and the links it carried`,
    `- [Hosts](${a('/hosts/')}): the sites linked most; every host has a page at \`/hosts/<host>/\``,
    `- [Kinds](${a(kindsPath)}): what each link is, read from its address; each kind's page follows`,
    ...kindPages,
    `- [Stats](${a('/stats/')}): linking volume by year, month, weekday and hour, notes, hosts and the Weekly Thing`,
    `- [About](${a(aboutPath)}): what this is, why links matter, and how it is made, in Jamie's words`,
    '',
    '## Optional',
    '',
    `- [Sitemap](${a('/sitemap-index.xml')}): every page`,
  ].join('\n')}\n`;
}
