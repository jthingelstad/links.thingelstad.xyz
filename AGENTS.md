# links.thingelstad.xyz

**Linking Things.** Every link Jamie Thingelstad has saved to Pinboard since 2005, as a
database: one page per link, and what connects them. It lives at
https://links.thingelstad.xyz/. Agents read every link through the thingelstad.com MCP
(`https://mcp.thingelstad.com/mcp`); the Linking Things MCP was retired on
2026-12-05 and `/mcp/` is a page that says so. The design is `docs/DIRECTION.md` and the data contract
is `docs/DATA.md`; read them before changing structure, URLs or data.

- Built with Astro and TypeScript on the POAP pattern (`poap.thingelstad.xyz`): static
  output, Pagefind over the record pages only, minimal JavaScript (search and its preview
  pane, the Kudos status line on record pages, turning the front page to today's quote,
  and the sky on the front page and at `/sky/`, WebGL with no library), no
  frameworks, nothing fetched at serve time from another host. The exceptions are the
  footer photo, `owner.avatar` from `shared/sites.json`, and Tinylytics, one script in
  production builds only (`PUBLIC_TINYLYTICS_ENABLED=true`, set by the deploy
  workflow; `design/tinylytics.md`). Never send a hit or a kudos from QA.
- **Data.** `data/` is written only by the Python tools (`tools/sync.py`,
  `tools/join_issues.py`, `tools/import_bookmarks.py`, `tools/sky.py`, `tools/enrich_*.py`;
  `tools/README.md`). Never edit it by hand. `src/lib/data.ts` is the only module that reads `data/links` and
  `data/derived`, and everything derived (hosts, years, weeks, appearances, mentions,
  saved twice, kinds) is derived there, in memory.
- **Public bookmark path.** `docs/BOOKMARKS.md` and hops 22 and 23 cover Feedbin stars, the Pinboard bookmarks they make and the public captures into the private S3 inbox. `tools/feedbin-stars.mjs` does both halves every half hour from the otto-ops Dagu job `copy-feedbin-stars-to-pinboard` (moved from the retired sync Lambda on 2026-12-05); its journal is `~/Library/Application Support/links.thingelstad.xyz/feedbin-stars.json`, never in git. The single `links-publisher` CodeBuild job combines the approved canonical snapshot with the full durable inbox into a build-local `data/derived/bookmarks.json`. Content arrivals make no Git commits. Canonical records and newer full snapshots control edits, privacy and deletion. This path never runs enrichment or the issue join. GitHub main promotes tested versioned source packages using OIDC; only the AWS publisher deploys the website. `tools/publication-context.mjs` verifies its role, project and current approved release before writes.
- **Issue source and bounded repair.** The default `join_issues.py` fetches Weekly main once into a temporary repository, resolves a full revision and reads only that exported tree. A failed source fetch leaves the derived join untouched; a successful process exit alone is not freshness. Explicit `--archive` remains for offline fixtures and isolated CI checkouts. The nightly uses this same default. Jamie lifted WT354's worked-example hold on 2026-10-28: "the hold repair was to use it as a test which we are now ready to do...". The bounded repair adds only derived issue associations through normal PR/CI/publication, with public issue/search evidence and a destination receipt. Bookmarks and unrelated data stay unchanged.
- **No bus join.** The inert `sync-join.yml` subscriber workflow went with Sync on 2026-12-05; issues join only through the nightly and the bounded repair above. Do not run a publishing replay to verify the issue source.
- **Enrichment.** `src/lib/enrichment.ts` is the only module that reads
  `data/enrichment` (`LINKS_ENRICHMENT` points it at `tests/fixtures/enrichment`
  for tests and screenshots). It keeps facts and drops every liveness field (dns,
  https, status, alive, final_url, redirects, errors) before a page, twin or feed
  sees it; `validate:site` fails if one gets through. Images are the tools' copies
  under `public/media/`, never hotlinked and never committed from here. A video is a
  click-to-play facade: no player request until the click.
- **The sky** (`docs/DATA.md`, "The sky"; DIRECTION.md, "The sky"): every public link
  as a star with a topic, a place in the Meaning and Time layouts and ten nearest
  neighbours, in `data/derived/sky.json` and `sky/<yyyy>.json`, drawn on the front page
  and at `/sky/` (the stage is `src/components/SkyStage.astro`) from two files
  (`src/lib/stars.ts`): `/sky/places.json`, where the stars are, which loads first, and
  `/sky/stars.json`, their names (the split is `PLACE_KEYS` in `src/lib/sky.ts`). The
  sky with WebGL on a wide screen, Doors on a phone or without it
  (`src/scripts/sky*.ts`; the shared arithmetic and Find, tested, are `src/lib/sky.ts`).
  Find lights stars by title and site in the browser with the search grammar, never
  Pagefind. The front page's address carries `?q=`, `?view=time` and `#<id>`. **Lens
  pages** (an issue, a year, a site, a kind, a link, a topic, `/topics/` and a day; `src/components/Lens.astro`,
  `src/lib/lens.ts`, `src/styles/lens.css`) put the page in a night panel beside the
  sky, which lights what the panel lists (`.link-list a.title`) or stands on the
  page's link; a star chosen there opens its page, and a topic's name its topic. Layout's `lens` marks `<html>`
  before anything draws; without the script, WebGL or the stars it is the plain page
  with the header. Hosts are "Sites" to a reader (Jamie, 2026-10-31); the URLs keep
  `/hosts/`. **The layout is
  fixed** (Jamie, 2026-10-30: "with a fixed star layout"): the nightly's `tools/sky.py`
  places a new link beside its neighbours and never moves a star; only
  `tools/one-shot/sky_layout.py`, run by hand from its own venv when the model or text
  recipe changes, moves them all. Vectors come from Cohere on Bedrock as
  `cloud-engineer` and stay out of git, in
  `~/Library/Application Support/links.thingelstad.xyz/vectors/`. Topic names are
  `content/topics.md`.
- **Kinds** (`src/lib/kinds.ts`): every link has one, from its host and path alone,
  first rule wins, "page" is the rest. The browser search imports
  the same file, so it takes no Node imports. Adding a kind adds a `/kinds/<kind>/`
  URL.
- **Voice** (`src/lib/voice.ts`): who a note speaks for, read from the note's form
  alone: bare text is Jamie's (`jamie`), a `>` blockquote is the page's words
  (`excerpt`), a blockquote inside Jamie's text is `mixed`. There is no year rule:
  the page excerpts the bookmarklet saved before 2017 were quoted at the source on
  2026-10-24. `agent` is provenance, read from the `_agent` tag, never from the text;
  the OpenClaw `pinboard-enrichment` skill added it to every note it wrote, until
  OpenClaw was retired on 2026-12-06. The
  site, the twins and the llms files label with it.
- **The database.** `npm run db` (`tools/build_db.py`, stdlib only) writes
  `public/links.db` from the JSON; `npm run build` runs it first. It is gitignored,
  deterministic, and facts only like the pages. The site never reads it.
- **The public fact.** `/sync-fact.json` carries the imported change stamp, newest joined issue id/time, the collection's count, newest save and build time (`links`), and public Feedbin star/capture identities. `tools/publish.mjs` reads it from the site bucket to skip a wake-up that is already published, and `tools/feedbin-stars.mjs` reads `bookmark_captures` to stop repeating wake-ups. Sync, which named it and reported arrivals from it (`tools/sync-receipt.mjs`), was retired on 2026-12-05; the receipt sender went with it. The publisher stack still sets an unused `SYNC_RECEIVED_BUS`, which the next `infra:apply` can drop.
- **The id** is the first 12 hex characters of md5 of the URL exactly as saved, and it
  comes from the data. Never recompute an id from a normalised URL. Normalisation is
  for joins only; `src/lib/normalize.ts` must agree with `tools/linking/urls.py`, and
  `npm test` checks that on every URL.
- **URLs are fixed** (DIRECTION.md, "Pages"): `/links/<id>/` with its `.json` and `.md`
  twins, `/hosts/<host>/`, `/kinds/`, `/kinds/<kind>/`, `/issues/<n>/` (the Weekly
  Thing archive key, `140-special` for the special issue), `/years/<yyyy>/` with its
  `llms.txt`, `/newest/`, `/search/`, `/sky/` (with `/sky/#<id>` on one link, which every record
  links), `/topics/` and `/topics/<slug>/` (the topic's name in `content/topics.md`, so a
  rename moves it), `/on/MM-DD/` (a Central calendar day in any year, 366 of them) with its `.json`
  twin (`/on/MM-DD.json`, which thingelstad.xyz's Linking Things gadget reads),
  `/surprise/` (a noindex door to a random
  record), `/about/`, the feeds (`feed.xml` and
  `feed.json` at the root and under each host, kind and topic page) `/links.json` and
  `/years/links.json` (the index of the collection in parts) and `/years/<yyyy>/links.json`,
  `/hosts.json`, `/issues.json`, `/links.db`, `/llms.txt` and `/mcp/` (the retired MCP's
  page). Kudos, feed readers, the Librarian and WT Builder depend on them.
  `src/lib/paths.ts` is the one place they are formed; `src/lib/data.ts` re-exports
  it for the pages.
- **`/llms.txt`** (`llmsTxt()` in `src/lib/dataset.ts`) keeps the shape llmstxt.org's
  reference parser reads: prose only above the first `##`, then every line under a
  heading (`###` too) is one `- [name](url): notes` item, one link, no brackets in the
  name. `validate:site` fails a built file that strays (`llms_shape_problems`); the
  year files are full text, not that shape.
- **Search grammar** (`src/lib/search-grammar.ts`): parsing a query (words,
  "phrases", -exclusions, `site:`, `year:`, `wt:`, `kind:`), the rule that keeps
  only real matches (a bare word by its first three letters, a "quoted" word whole),
  and `onHost`, what `site:` takes in (the host and the hosts under it), which the
  suggestions' counts use too. The browser search shows the index's order. Change the grammar there, never
  in either caller. No Node imports. The box's suggestions (`src/lib/suggest.ts`, shown by
  `src/scripts/suggest.ts`) read the word at the cursor with its `tokenAt` and suggest
  from `/search/suggest.json`, the search page's own file (not a fixed URL, not part
  of the dataset); `validate:site` checks it against `/hosts.json` and `/issues.json`.
- **The Linking Things MCP is retired** (2026-12-05; Jamie: "Yep. Let's do that"). The
  thingelstad.com MCP, at `https://mcp.thingelstad.com/mcp` (its own project with its
  own sign-in since 2026-12-06; the Librarian's server at `librarian.thingelstad.com/mcp`
  before that), holds every link (`source_kind: link`, ids `link-<id>`; `get_source` takes that id, the
  link's page URL or the saved page's own address), so the site's own server, its
  `links-mcp` stack and the `/mcp*` behaviour went. `/mcp/` is a static page that says
  so (`src/pages/mcp/index.astro`), and its address and Connect link are
  `THINGELSTAD_MCP` and `THINGELSTAD_MCP_CONNECT` in `src/lib/paths.ts`; a POST to `/mcp` reaches the site bucket, which
  takes GET and HEAD only, and gets the 404 page. The code is in git history before
  that date. `docs/DIRECTION.md`, "Agents and the MCP", has why it was built and why it
  went. Any `infra/*.json` change never goes live from a merge: it needs
  `npm run infra:plan`, a review, and `npm run infra:apply` on Jamie's go (below).
- **Times** are stored in UTC and shown in US Central, and years, months, weeks and
  the quote of the day turn over in Central too. Feed dates are Central with the real offset
  (RFC 822 in RSS, RFC 3339 in JSON Feed).
- **Reader-facing text never names Pinboard** (Jamie, 2026-10-23: "nobody needs to
  know pinboard exists"): pages, twins, feeds and llms files. Code comments and the docs may. Nor does any page say whether a
  link still works; links are not checked.
- **Prose is content.** The front page's quotes are `content/quotes.md` (format at the
  top of the file); a malformed entry fails the build with its line number. `/about/`
  is `content/about.md`, Jamie's words to edit: one `# ` title, then `## ` sections,
  or the build fails with the line.
- **Jamie's sites.** The strip, the footer h-card, the rel=me links and the shared type
  (`shared/sites.json`, `shared/tokens.css`, `shared/fonts/`) are vendored from
  `../shared/` (thingelstad.com's) by `npm run sites:sync`; `npm run sites:check` fails on
  drift. Never edit `shared/` here. No italics on sans-serif type. The strip ends with
  All Things (`strip_all`, 2026-11-10), after the list; on a phone the list scrolls
  sideways and All Things stays at the row's right end (`tools/check-site.mjs` checks it).
- **Share images.** A record's `og:image` is its own card (2026-10-25; Jamie: "Linking
  Things link cards with Jamie-voice notes only"), drawn by cards.thingelstad.com from the
  record's h-entry: the title, `p-host`, the day saved, a `p-issue` on each issue chip,
  and the note only when `p-voice` is `jamie`. `src/lib/card.ts` forms the card's URL,
  with `v` a hash of what the card shows, and is the only place `v` is computed; the
  card maker's own rules are in `../cards.thingelstad.com/AGENTS.md`.
  Changing what a record's h-entry carries changes its card, so check both. A lens page
  (an issue, a year, a site, a kind, a topic, `/topics/`, a day), the front page and
  `/sky/` name a sky card (2026-10-31; Jamie: "Approved: build Linking Things sky cards
  (a sky layout on cards.thingelstad.com, then og:image on every lens page), counts on
  issues and finished years only, the whole-sky card on the front page and /sky/"):
  the page passes Layout a `card` (kicker, name, count, the ids it lists), Layout writes
  it into main's h-feed (`p-kicker`, `p-headline`, `p-link-count` on an issue and a
  finished year only, `u-sky`), and `skyCardOf` in `card.ts` names the card, its `v` a
  hash of the words, the count, the sky's layout and the listed ids that have a star.
  The card is drawn over `/sky/card.json` (`cardSky` in `src/lib/stars.ts`: every star
  projected onto the card as the front page first shows it, its light from `starLight`
  in `src/lib/sky.ts`, which the sky's own colours use too), with the page's h-entries
  lit; the front page, `/sky/` and `/topics/` light nothing. Every other page's
  `og:image` (About, Search, Newest, Stats) is `/share.jpg` (the SEO scan, 2026-10-25), the live front page at
  1200 x 630 with a large Twitter card: `npm run share-image` (`tools/share-image.mjs`)
  redraws it by hand, with Tinylytics blocked; the count on it is a point in time.
  `SHARE_URL` points it at a local build (`npx astro preview`) when a change redraws
  the front page, so the image ships with it.
  `tools/validate-site.py` fails a record or a lens page that doesn't name its card,
  a lens page's h-feed that doesn't say what the card shows (or counts where the number
  still changes), a `/sky/card.json` that isn't the sky's stars, and any other page that
  names another image.
- **Secrets.** `.env`, `pinboard/` and `archive/` are never committed.
  `pinboard/posts_all.json` holds private bookmarks and must never be published or
  copied into `data/`. Never print the Pinboard token.
- Run `npm run lint`, `npm run format:check`, `npm run check`, `npm test`,
  `npm run sites:check`, `npm run validate:infra`, `npm run validate:data`,
  `npm run build`, `npm run validate:site` and `npm run test:ci-browser` before
  pushing. Chromium for screenshots: `npx playwright install chromium`.
- **Hosting** is S3 and CloudFront in four stacks (`infra/`), plus `links-publisher`,
  the single AWS CodeBuild publisher. GitHub main promotes tested source packages
  through its OIDC role; only CodeBuild deploys the site; `docs/deployment.md` has the stacks, the
  bootstrap, the DNS records and what a deploy uploads, removes and invalidates. The
  `links-site` distribution uses the shared `edge` web ACL (projects-sysadmin `edge-waf`
  stack; rules count only until tuned). A new
  file extension needs its Content-Type in `tools/delivery-plan.mjs` or the deploy
  stops. The sync and the enrichment run on the Mac as the nightly Dagu job
  `build-linking-things-nightly` (`tools/nightly.sh` at 00:30 Central; the job is
  `dags/build-linking-things-nightly.yaml` in `otto-ops`, moved there from launchd on
  2026-11-01), which commits `data/` and `public/media` as "Nightly: sync and
  enrichment, <date>" and pushes, and the push releases to the AWS publisher. CI never holds the token. The
  job needs the main checkout on `main` and clean, so work in a worktree. A night
  does a night's share of the host recheck (250 hosts for the 30-day check;
  `tools/README.md`, "After the first pass"), about 20 to 25 minutes, so the main
  checkout is busy from 00:30 to about 01:00 Central. **The nightly asks the Wayback
  Machine nothing** (Jamie, 2026-12-10, after archive.org stopped answering every lookup from 12-03: "I don't think it's a great thing that we're doing anyways, so I think we should just remove that process"). The `wayback` answers already in `data/enrichment/pages/`
  stay as recorded and nothing refreshes them; never add Wayback lookups back to the
  nightly or to any other schedule.
- **Sitemap dates** (2026-10-28, `src/lib/lastmod.ts`, the sitemap's `serialize` in
  `astro.config.mjs`): every URL carries the date its content last changed, never the
  build time. A record: saved, the newest issue that carried it, a later mention or
  second save. A list page: its newest row (saved, first issue). An issue: its date or
  its newest link. `/stats/` and `/about/` also take `data/sync.json`'s change stamp.
  There is no per-link edit date, so a note edited after saving is not seen on its
  record. A sitemap page with no date fails the build; `validate:site` checks the format.
  IndexNow still picks pages by bytes, not by `<lastmod>`.
- **IndexNow.** After a verified deploy, `tools/deploy.mjs` submits the sitemap pages
  that deploy changed or removed (`tools/indexnow.mjs`; `docs/deployment.md`, step 7).
  A failed ping never fails the deploy. Only the publisher's deploy pings;
  `npm run deploy:plan` shows the list. `public/<key>.txt` is the key file, public by
  design: never remove it or put it behind a redirect.
- The site sends a Content-Security-Policy (`infra/site.json`, 2026-12-24): its own
  files, Tinylytics, WebAssembly for Pagefind, each inline script by its hash, and
  frames only from the two video hosts. `npm run validate:site` fails when a built page
  has an inline script or a video host the policy does not name, so the nightly build
  stops before it publishes a page browsers would break. Add the hash it prints (or the
  host) to the policy and run `npm run infra:apply` before the page change merges.
- Infrastructure changes go through reviewed CloudFormation change sets with the
  `cloud-engineer` identity (`npm run infra:plan` to review, `npm run infra:apply` on
  Jamie's go, `npm run infra:attach` once for the certificate), never through the
  deployment role. `apply` plans each stack afresh and executes it at once, so read what
  it prints too. DNS records are code in the `thingelstad.xyz` Route 53 zone stack in
  `projects-sysadmin` (`config/dns-thingelstad-xyz-stack.yaml`; moved from Namecheap
  2026-10-27), changed by pull request and deploy there, never in a console.
