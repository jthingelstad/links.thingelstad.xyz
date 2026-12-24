# Deployment, storage and DNS

The pattern is POAP's (`poap.thingelstad.xyz`): a private web bucket that only CloudFront
reads, and pages deployed by one AWS CodeBuild publisher. GitHub main promotes
its tested source package using OIDC; content events use IAM. `docs/BOOKMARKS.md`
describes the durable inbox, canonical snapshot and publication receipts. Linking Things has no media bucket and no archive bucket; every
object is in `dist/`, the video thumbnails and book covers under `media/` included
(`public/media/`, written only by `tools/enrich_facts.py`, about 6 MB). Every path is
a file: the Linking Things MCP's `/mcp*` behaviour and its `links-mcp` stack went when
it was retired on 2026-12-05 (section "The retired MCP server").

## Stacks (us-east-1, account `<account>`)

| Stack               | Template                 | Holds                                                                                                                                                                              |
| ------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `links-certificate` | `infra/certificate.json` | ACM certificate for `links.thingelstad.xyz`, DNS validated                                                                                                                         |
| `links-storage`     | `infra/storage.json`     | `links-storage-web-<account>`: private, SSE-S3, versioned (replaced and removed objects kept 30 days), retained if the stack goes                                                  |
| `links-site`        | `infra/site.json`        | Distribution with origin access control, cache and header policies, the index and crawler functions, a 24-month access log without client addresses, no alarm (retired 2026-11-03) |
| `links-delivery`    | `infra/delivery.json`    | Main-only GitHub OIDC role: promote one approved source package and start/watch the AWS publisher                                                                                  |
| `links-publisher`   | `infra/publisher.json`   | One serialized CodeBuild project, its scoped site role, logs and EventBridge bookmark trigger                                                                                      |

Live ids and ARNs are in `infra/deployment.json`; `tools/bootstrap-infra.mjs` writes them.
`npm run validate:infra` pins what the templates promise (one private bucket, HTTPS
through OAC, a path-only cache key, no client addresses in the log, the role's exact
subject and actions), and cfn-lint checks the schema, on every push.

## Bootstrap, once

With the `cloud-engineer` identity (`AWS_PROFILE=cloud-engineer`, us-east-1):

```sh
npm ci
npm run infra:plan     # creates a change set for each stack and prints it; executes nothing
```

Review the printed changes; `apply` runs only on Jamie's go. `apply` does not execute the
change sets `plan` made: it plans each stack afresh, prints the new change set and
executes it at once, stack by stack. Executing one deletes the stack's other change sets,
and a stack with nothing to change is left a FAILED "no changes" set until someone
deletes it. Same template, same parameters, so the changes match `plan`'s unless the live
stack moved in between; read what `apply` prints all the same.

```sh
npm run infra:apply    # plans each stack again, executes it, and prints the DNS records
```

The order is storage, site, storage again (the bucket policy names the distribution), publisher, delivery, certificate. The
certificate stack waits until ACM sees its validation record, so `apply` prints both
records as soon as they exist and keeps waiting (up to an hour) while they are added to the
zone stack (see DNS below). If it is cut off, run it again: finished stacks
report no changes and a stack still in progress is waited for. When ACM shows ISSUED:

```sh
npm run infra:attach   # gives the distribution its alias and certificate
```

Then set the repository variable `AWS_DEPLOY_ROLE_ARN` to the deployment role ARN the
script printed (Settings, Secrets and variables, Actions, Variables). From then on every
push to main deploys. A later `infra:apply` keeps the attached certificate (it reads the
site stack's current parameter), and a stack that failed to create
(`ROLLBACK_COMPLETE`) has to be deleted on Jamie's go before it is created again.

## DNS

`thingelstad.xyz` is a Route 53 hosted zone, and every record in it is code in the
`dns-thingelstad-xyz` stack: `config/dns-thingelstad-xyz-stack.yaml` in
`projects-sysadmin`. DNS moved there from Namecheap BasicDNS on 2026-10-27; Namecheap is
still the registrar but no longer serves the zone. A record changes by a pull request to
that stack and a deploy, never in a console and never at Namecheap. The site's two
records are there:

| Type  | Host                                                        | Target                                           |
| ----- | ----------------------------------------------------------- | ------------------------------------------------ |
| CNAME | `links`                                                     | the CloudFront domain in `infra/deployment.json` |
| CNAME | the ACM validation host (`_<hash>.links`, printed by apply) | the ACM validation value (keep it for renewal)   |

The bootstrap script still prints them as host and target, the form Namecheap's panel
took at launch; put them in the zone stack instead. The certificate stack can own its validation record later
(`DomainValidationOptions` with the zone's `HostedZoneId`); until then it stays in the
zone stack.

## Every push to main

`.github/workflows/ci.yml`, on every push and pull request: lint, format, types, the
Node and Python tests, the shared-files check, Ruff, `npm audit`, cfn-lint, infrastructure
and data validation; CodeQL; a credential-free build from the committed `data/`, the
site validator (links, metadata, sitemap, twins, Pagefind) and Chromium checks at desktop
and phone widths against `dist/` served behind the edge function
(`npm run test:ci-browser`). On main the build turns Tinylytics on
(`PUBLIC_TINYLYTICS_ENABLED=true`; the layout still loads it only on the production host)
and keeps the verified `dist/` as an artifact. Once every gate passes, the release
job uses OIDC to promote the clean tested source commit and canonical data snapshot
as a versioned package in the private inbox bucket. `npm run publisher:release`
starts and watches the single AWS publisher. That publisher combines the source
snapshot with all public bookmark captures, validates data, builds and validates
the site and runs `npm run deploy`.
Bookmark events use the same publisher and approved package. They never create
commits or run CI. Only a complete verified publication writes the private success
marker; duplicate wake-ups can then exit without rebuilding.

For this migration use `npm run infra:plan -- --publisher-only` and
`npm run infra:apply -- --publisher-only`; these touch only the new publisher and
existing GitHub promotion role. Commit the generated publisher role ARN. The
GitHub role loses its direct site, inbox and MCP grants. (Sync's `ReceiverRoles`
granted the publisher its received-event contract until Sync retired on 2026-12-05.)

`npm run deploy:plan` prints what a deploy would do with any identity in the account and
writes nothing.

## What a deploy uploads, removes and invalidates

`tools/deploy.mjs` with the rules in `tools/delivery-plan.mjs` (tested in
`tests/deploy.test.mjs`):

1. **Diff.** Every built file is hashed (md5) and the bucket is listed (ListObjectsV2,
   1,000 keys a page, about 74 calls). Objects are stored exactly as built, never
   pre-compressed, so a single-part upload's ETag is its md5 and only keys whose ETag
   differs are uploaded. When the header rules change, the fingerprint in
   `revision.json` changes and the next deploy uploads everything, so stored headers
   always follow the rules.
2. **Upload** in publication order: content-addressed assets, then what pages name by a
   fixed name (twins, feeds, Pagefind's entry file and scripts), then pages,
   `revision.json` last. Before each group the deploy checks the approved S3 package is still current, so a superseded run stops.
3. **Remove** page keys the build no longer has, then invalidate, then remove stale
   content-addressed assets (so a cached page never names a missing stylesheet).
   Removal is the policy because a link made private at Pinboard must leave the site.
   Tombstones for links deleted at Pinboard are decided but not built
   (`docs/DIRECTION.md`); until they are, a deleted link's page is removed like any
   other. Versioning keeps every removed or
   replaced object for 30 days; the deployment role cannot delete versions.
4. **Guard.** A deploy that would remove more pages than the larger of 100 and 2% of the
   live pages stops before writing anything and prints the first few keys. If the
   removal is intended, run the workflow by hand (Actions, Validate and deploy, Run
   workflow on main) with `allow_removals` set to the exact count it printed.
5. **Invalidate** `/*`, one path, when the deploy changed or removed anything but
   content-addressed assets; nothing otherwise. CloudFront's first 1,000 paths a month
   are free across the whole account, then $0.005 a path, and `/*` counts as one (Jamie,
   2026-11-03: one wildcard invalidation per deploy).
6. **Verify** `/`, `/revision.json` and one record's page, `.json` and `.md` twins from
   CloudFront: same bytes and the Content-Type the deploy stored; and that
   `/links/<id>` redirects to `/links/<id>/`.

7. **IndexNow** (`tools/indexnow.mjs`, tested in `tests/indexnow.test.mjs`; Jamie
   approved 2026-10-28). After the checks pass, the deploy POSTs to
   `https://api.indexnow.org/indexnow`, which passes the URLs to Bing, Yandex,
   Seznam, Naver and Yep. It sends the pages whose built bytes differ from the live
   object (md5 against the listing, so a headers-only re-upload sends nothing) and
   that the sitemap lists (noindex pages are not in it), plus the pages the deploy
   removed. Nothing changed, nothing sent; 10,000 URLs a request. The key is public
   by design and shared with thingelstad.xyz and weekly.thingelstad.com: its file
   ships from `public/79f379d18599eeec9bebf34c9a2a5deb.txt` (the key and nothing
   else, `text/plain`). A refusal or a network failure is logged and the deploy
   carries on. `npm run deploy:plan` lists what a deploy would send and sends
   nothing; no other path pings.

One consequence of removing stale Pagefind chunks: a search page left open across a
deploy can fail to load an old chunk until it is reloaded.

## Content types, caching and compression

| Objects                                                                 | Content-Type                                                                 | Cache-Control                                  |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------- |
| Pages (`.html`)                                                         | `text/html; charset=utf-8`                                                   | `public,max-age=0,s-maxage=60,must-revalidate` |
| JSON twins and other `.json`                                            | `application/json`                                                           | the same                                       |
| Markdown twins (`.md`)                                                  | `text/markdown; charset=utf-8`                                               | the same                                       |
| Feeds, `feed.xml` and `feed.json` wherever they sit                     | `application/rss+xml; charset=utf-8`, `application/feed+json; charset=utf-8` | the same                                       |
| Sitemaps (`.xml`), `robots.txt`, `llms.txt`, `years/<yyyy>/llms.txt`    | `application/xml; charset=utf-8`, `text/plain; charset=utf-8`                | the same                                       |
| Pagefind's entry file, scripts and wasm                                 | JSON, JavaScript, `application/octet-stream`                                 | the same                                       |
| `_astro/` bundles and fonts, Pagefind `.pf_*` chunks (named by content) | by extension                                                                 | `public,max-age=31536000,immutable`            |
| `favicon.svg`                                                           | `image/svg+xml`                                                              | `public,max-age=3600`                          |
| Thumbnails and covers, `media/<youtube,vimeo,books>/<id>.jpg`           | `image/jpeg`                                                                 | `public,max-age=3600`                          |

A file with an extension not in `tools/delivery-plan.mjs` stops the deploy before
anything is written. The response headers policy adds `Access-Control-Allow-Origin: *`
for GET and HEAD, so the JSON and Markdown twins and the exports can be read from a page
on any origin; everything here is public data. The edge function redirects `/hosts/<name>` to `/hosts/<name>/`
(host names have dots, `/hosts/obsidian.md/`), so no file but `hosts/index.html` may sit
directly under `hosts/`; the deploy refuses one. It also redirects any `.../index.html`
to its route, so each page has one address.

A second function, on the viewer response, adds `X-Robots-Tag: noindex` to everything
that is not `text/html`: the twins, the feeds, the exports, the llms files, the sitemaps
and the images. Search engines index the pages only, so 16,000 Markdown and JSON copies
of the records never compete with them (Jamie, 2026-10-24: make sure crawlers are not
"penalizing us"). The 404 page carries its own `noindex` meta tag.

CloudFront compresses with Brotli or gzip for clients that ask, for the types on its list
(HTML, JSON, XML, CSS, JavaScript, plain text, SVG) between 1 KB and 10 MB. Markdown
(`text/markdown`) is not on that list, so the twins (2 KB on average) go uncompressed,
and so would a single JSON file over 10 MB. The year llms files are under 1 MB each, so
they are compressed. A client that sends no `Accept-Encoding`
(Python's urllib, curl without `--compressed`) gets the plain bytes.

## The retired MCP server

Linking Things ran a read-only MCP server at `/mcp` from 2026-10-24 to 2026-12-05: a
Lambda Web Function in the `links-mcp` stack, behind the site's distribution on a
`/mcp*` behaviour. Jamie retired it on 2026-12-05 ("Yep. Let's do that"): the
thingelstad.com MCP (then `https://librarian.thingelstad.com/mcp`, the Librarian's server;
`https://mcp.thingelstad.com/mcp` since 2026-12-06)
holds every link, and nearly all of this server's traffic was Sync's probe, which then
read `/sync-fact.json` until Sync itself retired the same day. The code, the template (`infra/mcp.json`) and its tests are in
git history before that date.

What went: the `/mcp*` behaviour, its origin access control and policies on
`links-site`; the publisher's `McpDelivery` grant; the `links-mcp` stack (the function,
its endpoint, the execution role and logs), deleted at 2:15pm Central; and its code
bucket, `links-mcp-code-<account>`, which the stack retained, emptied of its eight
October deploy packages and deleted at about 4:25pm the same day (Jamie's choice).
`/mcp/` is now a static page (`src/pages/mcp/index.astro`) pointing to the
thingelstad.com MCP. A POST to `/mcp` reaches the site bucket's behaviour, which allows
GET and HEAD only; CloudFront answers 403, which the distribution's error responses turn
into the 404 page.

## The nightly job: sync and enrichment on the Mac, not in CI

`PINBOARD_API_TOKEN` lives in `.env` on Jamie's Mac and the raw export
(`pinboard/posts_all.json`) holds the private bookmarks; neither is ever in GitHub. CI
never calls Pinboard and holds no Pinboard secret. Instead `tools/nightly.sh` runs on the
Mac every night and commits what changed; its push to main is the deploy.

**What it does** (`tools/README.md`, "The nightly job"): checks that the checkout is on
`main` and clean, fetches and fast-forwards (pushing an earlier run's commit first);
loads `.env` and `GITHUB_TOKEN` from `gh auth token` without echoing either; runs
`sync.py` and `join_issues.py` (an isolated, freshly fetched and pinned Weekly main
archive, never the active local Weekly checkout); `sky.py`, which embeds the new links
on Bedrock as `cloud-engineer` (the profile's `credential_process` needs no login) and
makes them stars, keeping the vectors in
`~/Library/Application Support/links.thingelstad.xyz/vectors/`; `enrich_pages.py --prune`, which drops what was observed about links that are
no longer public (offline); then, one after another, `enrich_hosts.py --limit 250`,
and `enrich_facts.py --limit 500`;
validates `data/`; commits `data/` and `public/media/` as `Linking Things nightly` with
the message `Nightly: sync and enrichment, <YYYY-MM-DD>` and each step's summary in the
body; and pushes to main with retries after 2, 4, 8 and 16 seconds. A Pinboard rate
limit, a Bedrock failure or a GitHub rate limit is logged and the
run goes on (after a Bedrock failure the new links wait a night for their stars); a failed
validation exits 1 and leaves the tree as it is for a look. A run that publishes after
`sky.py`, `enrich_hosts.py` or `enrich_facts.py` failed ends with exit 4 and names them in
the log's last line, so the scheduler does not record a clean night.

**When:** 00:30 Mac time (US Central), from Dagu, the scheduler in the `otto-ops`
repository: the job is `build-linking-things-nightly`
(`dags/build-linking-things-nightly.yaml` there, schedule `30 0 * * *`, a three-hour
timeout), which runs `/bin/bash tools/nightly.sh` from the main checkout. It ran from
launchd (`com.thingelstad.links-nightly`) until 2026-11-01; that plist is no longer in
this repository and no launchd job is loaded. A first pass over the 7,064 hosts and 16,524 Wayback lookups
takes about three weeks of nights of about three hours each (2026-10-24: 1,000 hosts in
75 minutes, 800 Wayback lookups in 97 minutes at the 6 s pace, committed at 03:21
Central). That pass ended on 2026-11-17. Since 2026-11-29 the per-night host limit in
`tools/nightly.sh` is a night's share of the 30-day host check (250 hosts), so a night is
about 18 minutes of host checks, the same every night. With 1,000 the rechecks came back
as the waves the first pass made, a week of 70-minute host checks each month. The
Wayback lookups left the nightly on 2026-12-10 (Jamie, 2026-12-10, after archive.org stopped answering every lookup from 12-03: "I don't think it's a great thing that we're doing anyways, so I think we should just remove that process"); from 12-03 every lookup had
failed and the step took most of an hour. The answers already recorded stay; nothing asks
the archive again.

**Logs:** `~/Library/Logs/links/nightly.log`, every line stamped in US Central, with each
tool's full output. Dagu keeps each run's status and output too (`dagu status
build-linking-things-nightly`, `dagu history build-linking-things-nightly`, or its UI).
The `nightly.out` and `nightly.err` beside the log are launchd's, last written on
2026-11-01. The lock is
`~/Library/Logs/links/nightly.lock`.

**The checkout must be left on `main` and clean.** Do other work in a separate worktree
or clone. A checkout on another branch, with an uncommitted change or an untracked file,
or diverged from origin, makes the job exit 2 without touching anything; the log says
why, and the next night tries again.

**Install and changes:** nothing is installed from this repository. The schedule, the
timeout and the command are the job file in `otto-ops`, changed by a pull request there
(its `AGENTS.md` has how a job goes live and how to check runs). The script makes its
own log directory.

**A bounded trial by hand**, from the checkout, on main and clean:

```sh
tools/nightly.sh --dry-run                           # the plan; no network, no writes
tools/nightly.sh --hosts 20 --facts 10              # a real run, a few minutes, then a push
tail -40 ~/Library/Logs/links/nightly.log
```

The real trial commits and pushes like the nightly run, so it deploys.

## Cost

The build is about 73,700 objects and 284 MB: 23,970 pages, 16,525 JSON and 16,524
Markdown files, and 16,687 Pagefind files.

- **First deploy:** one PUT per object, about 73,700 at $0.005 per 1,000: about $0.37.
  Listing, the invalidation and the checks are fractions of a cent.
- **A no-change push:** about six uploads (the few Pagefind files that differ from build
  to build, and `revision.json`) and one invalidation path (`/*`): nothing measurable.
- **A sync or a template change:** a template change rewrites every page, about 24,000
  PUTs, about $0.12; a nightly sync and enrichment commit is hundreds to a few thousand
  PUTs, about a cent (the first full facts run added 292 images, 6 MB).
- **Monthly, at this site's traffic:** S3 storage under a cent (0.3 GB, plus 30 days of
  replaced versions); CloudFront within the always-free 1 TB, 10 million requests and 2
  million function invocations; the access log within the 750 bytes a request CloudFront
  delivers to CloudWatch Logs free, 24 months of storage a few cents a month at most; the 5xx alarm
  $0.10; the certificate free. About $0.15 to $0.50 a month, most of it the alarm and
  template-change deploys. No Route 53.

## Later: the archive

The 70 GB Pinboard archive is for data only and never served (`docs/DIRECTION.md`, "The
archive"); it stays on the Mac. If a backup copy in S3 is wanted, it would be a separate
private bucket (Glacier class, every version kept, no CloudFront grant, no access for the
deployment role) in its own stack, not a prefix of the web bucket. Nothing here creates
it.

## Differences from POAP

- One bucket: no archive bucket, no media prefixes, no write-once media rules, no
  `media:*` scripts.
- No read-only build role: the build reads nothing from AWS.
- The deploy removes keys the build no longer has (POAP never removes), behind the
  removal guard.
- The edge function also redirects `/hosts/<name>` (a host name has dots) and keeps a
  repeated query parameter.
- Objects are stored uncompressed and diffed by ETag in one listing; a change in header
  rules re-uploads everything via the fingerprint in `revision.json`.
- `infra:apply` after `infra:attach` keeps the certificate: it reads the site stack's
  `CertificateArn` parameter (POAP's script reads an output the site stack does not
  have, so a second apply there would detach the certificate).
- The certificate stack goes last and the validation record is printed while it waits,
  so both DNS records are added in one visit.
