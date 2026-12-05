# Linking Things

Every link Jamie Thingelstad has saved to Pinboard since 2005, as a database: one page
per link, and what connects them. Astro, TypeScript and Pagefind, static. Agents
read every link through the thingelstad.com MCP (`https://librarian.thingelstad.com/mcp`).

```sh
npm install
npm run dev            # http://127.0.0.1:4321 (no search index in dev)
npm run build          # dist/, then the Pagefind index
npm run validate:site  # checks dist/ (pages, links, sitemap, feeds, data files)
npm run preview
```

`npm run infra:plan`, `infra:apply` and `infra:attach` manage the CloudFormation stacks
(`docs/deployment.md`).

## For machines

Everything a page shows is also data, built with the pages:

- `/links/<id>.json` and `/links/<id>.md`: each record's JSON and Markdown twins.
- `/feed.xml` (RSS 2.0) and `/feed.json` (JSON Feed 1.1): the newest 50 links. Every
  host page has its own pair, `/hosts/<host>/feed.xml` and `/hosts/<host>/feed.json`.
  Dates are US Central with the real offset.
- `/years/links.json` and `/years/<yyyy>/links.json`: the collection in parts, the way
  to read it. Each part holds one Central year's records exactly as `/links.json` has
  them, newest first; the index (`version` 2) lists the parts newest year first with
  each one's url, count, bytes, first and last save and sha256, so a reader fetches only
  the parts whose hash changed (Jamie, 2026-12-05: "I think links.json should be split
  into multiples files with an index. It is too much data.").
- `/links.json`: every public record in one file (11.2 MB, past the 10 MB CloudFront
  compresses; read the parts instead), newest first, with Pinboard's fields in
  Pinboard's order (`id, hash, url, title, note, saved, tags, toread, meta`) plus its
  `permalink` and its `kind` (`src/lib/kinds.ts`). `/hosts.json` (host, count, first,
  last, url) and `/issues.json` (the Weekly Thing join, with each issue's page here).
- `/links.db`: the same public data as one SQLite file (`tools/build_db.py`).
- `/llms.txt` (llmstxt.org), which lists `/years/<yyyy>/llms.txt`: every record saved
  that year (Central), newest first, as a slim row with the note in full. The largest
  year is under 1 MB.
- `/newest/` is the newest 50 as a page.
- `/sky/` is every link as a star, placed by what it says, its ten nearest in meaning a
  click away; `/sky/#<id>` opens on one link. On a phone, or without WebGL, it is one
  link at a time with its neighbours as doors.
- `/mcp/` says the Linking Things MCP is retired (2026-12-05) and points to the
  thingelstad.com MCP, `https://librarian.thingelstad.com/mcp`, which holds every link
  beside the blog, The Weekly Thing and the podcast. It signs readers in
  (https://thingy.thingelstad.com/connect/ has the steps). A call reads saved links
  when it names `source_kind: link`; a link's id there is `link-` and the same twelve
  characters as its page here (`/links/<id>/`). `get_source` takes that id, the link's
  page here, or the saved page's own address.

## Analytics

Tinylytics and the public Kudos on each record load only from a production build:
`PUBLIC_TINYLYTICS_ENABLED=true`, which the deploy workflow sets for `npm run build`
and `npm run validate:site`, and only on links.thingelstad.xyz. Every other build has
no reference to tinylytics.app, and `npm run validate:site` fails if it does
(`design/tinylytics.md`).

`docs/DIRECTION.md` is the design, `docs/DATA.md` the data contract, `AGENTS.md` the
rules, and `tools/README.md` the data tools.
