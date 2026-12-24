# Direction: Linking Things (links.thingelstad.xyz)

Written 2026-10-23, the first session on this project, before any code. Everything
measured below was measured that day against the live Pinboard export
(`pinboard/posts_all.json`, fetched 2:52 PM Central) and the sibling repos on this Mac.

## What it is

**Linking Things** (the name, Jamie, 2026-10-23). Every link Jamie has saved since
2005, as a public, searchable, connected database.
One permalink per link. Search that feels like a private Google over twenty-one years
of curation. Topics and hosts to browse by. Every link knows where else it appears
(a Weekly Thing issue, a blog post, a podcast episode), what Jamie wrote about it,
what it points at and what points at it. Machine interfaces (JSON, Markdown,
`llms.txt`, a feed, a SQLite file) beside every human page. An homage to the
hyperlink.

This is the fourth run at the idea, and the first with the whole corpus and a
real connection layer:

- **links_thing (2012)**: a Semantic MediaWiki bookmarking wiki, nearly 4,000
  links imported from Pinboard, with calendar, video and statistics views; gone by 2015.
- **Link Thing (2017 to 2021)**: a Jekyll (later Blot) link blog at
  links.thingelstad.com, posts written from the Pinboard API, Lunr.js search over
  9,000 links, index pages per site, comments; gone after December 2021.
- Jamie, Weekly Thing 274 (January 2024): "I may create a link blog again in the
  future, but if I did I want it to not be blog-date-centric but instead
  content-keyword-search centric."
- Jamie, "How I Find Links for the Weekly Thing" (October 2023): "That link is now
  in link archive permanently. To me this feels like an ever growing database of
  knowledge. I'd love to do more with this database."

The earlier two were blogs with a date spine. This one has a search spine and a
graph. That is the difference to protect.

## Settled with Jamie, 2026-10-23

- **Serving costs nothing and runs nothing.** Static files on S3 and CloudFront; no
  server, no database and no model call answers a visitor. Search is Pagefind in the
  browser. Model cost is welcome at ingestion and build time (topics, neighbours,
  excerpts). The conversational layer is Thingy and the Librarian, not this site.
- **The Librarian ingests this site** as another source, the way it ingests Things
  I've built. The link becomes the unit the Librarian reasons with; the Weekly Thing
  as a source is mostly subsumed by the blog and the links as specific units, and the
  Weekly Thing stays indexed too (section "The Librarian").
- **Tinylytics is on this site, with public Kudos on every link** (the name, Jamie,
  2026-10-23: "let's use that name instead of like"), the count shown the way
  Tinylytics shows it.
- **RSS and JSON Feed** for the site, every host and every topic.

## What we have (measured 2026-10-23)

| Fact | Value |
| --- | --- |
| Bookmarks | 16,882, first 2005-08-02, latest 2026-10-23 |
| Public (`shared: yes`) | 16,524; private 358 (never published) |
| With a note (`extended`) | 13,075 (77%), median 243 characters, longest 23,492 |
| Notes with Markdown links inside | 1,715; 1,793 notes carry a bare URL |
| Tags | Four only: `_brief` 2,601, `_feature` 402, `_local` 25, `_exclude` 18. No topic tags survive. 13,836 bookmarks are untagged. |
| Distinct hosts | 7,259 (www stripped); 5,959 hosts have exactly one link |
| Top hosts | youtube.com 302, medium.com 266, github.com 256, macstories.net 239, nytimes.com 208 |
| Scheme | 6,901 saved as `http://` (41%), 9,981 as `https://` |
| Near-duplicate URLs | 43 groups (41 pairs, 2 triples) differ by scheme, www, trailing slash, escape, fragment or case |
| In a Weekly Thing issue | 6,465 links (39% of all; 41% to 87% of each year since 2017) |
| In two or more issues | 0. A link featured again was always saved again under another URL form |
| Note links to another saved link | 202 edges from 190 notes; 226 note links go to Jamie's own sites |
| Hosts that no longer resolve | 21 of a random 300 (7%), carrying 22 of those hosts' 568 links |
| `hash[:12]` unique | Yes, across all 16,882, so Pinboard's own short id works as ours |

Two things in the data shape the design:

1. **There are no topic tags.** Jamie used to tag by topic and stopped; the four
   tags left are WT Builder's filing marks. Topics have to be derived (section
   "Topics").
2. **The note is not always Jamie's voice.** From 2007 to 2016 most notes were
   page excerpts captured by the bookmarklet as bare text (3,874 notes opened with a
   quote mark; the 2008 median note was 593 characters). From 2017 on they are Jamie's
   commentary, often with a quoted excerpt in a Markdown blockquote. On 2026-10-24 the
   old notes were cleaned at the source to the same form: the page's words became
   blockquotes, tool text was dropped, Jamie's own words stayed bare. So one rule
   covers every year: bare text is Jamie's, a blockquote is the page's. The record
   page shows both and never labels an excerpt as Jamie's words. Since 2026 a few
   notes are summaries an agent wrote for Jamie's reading queue: the `_agent` tag
   records that at the source, and the `agent` label is read from the tag, never from
   the text (2026-10-24).

### The join to the Weekly Thing is clean

Every issue on weekly.thingelstad.com carries its links in front matter (21 imported
issues of 2017 and 2018 list none there, so the join reads their bodies; docs/DATA.md)
(`links: [{url, text, domain, heading_context, section}]`), 6,510 rows across 330
issues. Normalising URLs (scheme, www, trailing slash, tracking parameters) matches
6,465 of them (99.3%) to a Pinboard bookmark, 6,465 distinct links. The 45 misses are mobile hosts,
tracking-parameter variants and Jamie's own sites. "Appears in WT350" is a build-time
join, no new data entry. The Librarian's link index goes further (19,922 links across
issues, blog and podcast, with a role of headline, commentary or journal, queryable by
URL through `find_links`), so "appears in" can extend to blog posts and episodes.

## What the site does

### Pages

| URL | What |
| --- | --- |
| `/` | The sky (2026-10-31, section "The sky", "The front page"): standing back over every star, with Find, Meaning and Time, Play and the ways in (Newest, Years, Issues, Topics, Sites, Kinds, Stats, About) in its bar, and a card saying what the sky is with the quote of the day from `content/quotes.md` and three lens chips (On this day, the reader's own Central today; the latest issue; Topics). Doors on a phone or without WebGL. `/?q=<words>` opens with Find holding the words, `?view=time` in Time, `#<id>` on one link. The site header is left off this page. Without the script, or when the stars do not load, it is the plain search box it was from 2026-10-23 (the wordmark, the box, the count and the ways in) |
| `/search/?q=` | Results: title, host, saved date, a snippet of the note, a WT chip; filters for topic, year, kind, in a Weekly Thing, has a note; sort by relevance or date. Built: `kind:video` keeps one kind and, with no other words, links that kind's page; the box suggests as an operator is typed; on a wide screen the result moved to shows in a pane beside the list (section "Search") |
| `/search/suggest.json` | What the search box suggests from: every host with its count and its links in each Central year, every issue with its title, Central date and saved links, each year's and kind's count. The search page's own file, shaped for it and free to change with it; not part of the dataset |
| `/links/<id>/` | The record (below). `<id>` is the first 12 hex characters of md5 of the saved URL, which is Pinboard's API `hash`; anyone can compute it from the URL |
| `/links/<id>.json`, `/links/<id>.md` | Machine twins of the record, the Things I've built pattern |
| `/hosts/<host>/` | Every link from a host, newest first, with the host facts (section "Enrichment") |
| `/kinds/` | Built: the eight kinds (section "Special hosts and kinds"), each with its count and a line on what it holds. Linked from the site header and the front page |
| `/kinds/<kind>/` | Built: a kind's links by year, newest first, with its feed pair. A page lists at most the newest 1,000 and says so when it stops; only "page" (15,690 links) is that large, and every link is on its year's page |
| `/issues/<n>/` | The links that appeared in Weekly Thing n, in issue order, pointing at weekly.thingelstad.com/archive/n/ |
| `/topics/` | Built (2026-10-31): every topic in its family, largest first, with its count; a lens on the whole sky, where each topic's name opens its page |
| `/topics/<slug>/` | Built (2026-10-31): a topic's links, newest year first, with the sites most present in it, the issues that carried most of it, the topics beside it (those its links' nearest neighbours most often fall in) and its feed pair; a lens lighting its links. The slug is the topic's name (`content/topics.md`) |
| `/years/<yyyy>/` | The year's links by month, with the year in bars at its head (2026-10-31): the links saved each month, each column opening its month, and the five topics and five sites with the most of the year's links, each opening its page |
| `/on/MM-DD/` | Built (2026-10-31, back as a lens): every link saved on one Central calendar day in any year, newest year first, each with its weekday and, where the time saved is real, the time; a lens lighting them in Time, with the day before and after as chips. 366 pages, `/on/02-29/` among them. Each record's saved date links its day. Its JSON twin `/on/MM-DD.json` (2026-11-12) holds the same links, newest first, each with its note and the note's voice, for thingelstad.xyz's Linking Things gadget |
| `/newest/` | Built: the newest 50 links, the site feed's links, as a page |
| `/surprise/` | Built: Surprise me, a door that replaces itself with one record at random, drawn from the records with Jamie's own words or a Weekly Thing; noindex and out of the sitemap, but crawlable, so crawlers can read the noindex |
| `/sky/` | Built (section "The sky"): every link a star in the Meaning and Time layouts, with Play; Doors on a phone or without WebGL. `/sky/#<id>` opens on one link, and each record page's Sky row links to its star. The page's own HTML is the constellations, every topic in its family with the links at its middle, for a reader without the script and for search engines. Since the sky became the front page (2026-10-31) it is out of the site header but stays, with its URL |
| `/sky/stars.json` | The sky page's own file, as `suggest.json` is the search page's: every star's id, title, site, Central day, whether it has a note, topic, places in both layouts (to a tenth) and neighbours as indexes, then the topics and families. No notes: a card fetches the link's JSON twin. 2.9 MB, 1.1 MB gzipped, for 16,558 stars (2026-10-30). Shaped for the page and free to change with it; not part of the dataset |
| `/sky/card.json` | Built (2026-10-31, Phase 3): the sky the lens pages' share cards are drawn over, read only by cards.thingelstad.com: every star's place projected onto the card as the front page first shows it (x and y on a 1200 x 562 card), its light and warmth, in `/sky/stars.json`'s order, and each topic's glow. About 600 KB. Shaped for the cards and free to change with them; not part of the dataset |
| `/stats/` | Linking volume along its dimensions (section "Statistics") |
| `/about/` | The homage, in Jamie's words: what this is, why links matter, how it is made. Built from `content/about.md` (a `# ` title, then `## ` sections; the build fails on any other shape), a first draft in Jamie's voice from the Librarian for Jamie to edit. Linked from every page's footer |
| `/feed.xml`, `/feed.json` | The newest 50 links as RSS 2.0 and JSON Feed 1.1, the Link Thing feed reborn; every host, kind and topic page carries its own pair at `feed.xml` and `feed.json` under its path. Built for the site, all 7,064 host pages (the host's newest 50) and the eight kind pages (the kind's newest 50); topics with the topic pages. Each item is the record: its permalink as link and id, the destination and the note as content, Central dates with the real offset, tags as categories. Every page advertises the site pair; a host page advertises its own first |
| `/links.json`, `/hosts.json`, `/issues.json`, `/topics.json` | The whole public dataset. Built: `links.json` (every record, newest first, Pinboard's fields plus `permalink` and `kind`; section "If Pinboard went away"), `hosts.json` (host, count, first, last, url) and `issues.json` (the join, with each issue's `page` here and each saved link's `permalink`). `topics.json` comes with topics |
| `/links.db` | The SQLite database the site is built from, public fields only. Built: `npm run db` (`tools/build_db.py`, first step of `npm run build`) writes `public/links.db`, never committed, from the same JSON the pages read. Tables: links, hosts, issues, appearances, host_facts, wayback, facts, and meta (built_at, method, version, row counts). Facts only, as on the pages: nothing that says whether a host or page works. Deterministic: the same `data/` makes the same bytes, and built_at is the newest moment in the data, not the clock. 13.4 MB on 2026-10-23, served as `application/vnd.sqlite3` |
| `/llms.txt`, `/years/<yyyy>/llms.txt` | As on every other site of Jamie's. Built: `llms.txt` in llmstxt.org's shape (the data files, the record shape, the pages, and each year's file with its link count and size). A year's file holds every record saved in that Central year, newest first, as a slim row: title, URL, date saved and host, tags, the issues it appeared in, the permalink, then the note in full. 22 files, 10.6 MB together, the largest (2008) 0.8 MB; a year past about 4 MB would split by month, and `validate:site` fails one. They replaced `llms-full.txt` (every twin in one 36 MB file) on 2026-10-23 |

### The id

Pinboard's API `hash` is md5 of the saved URL, verified 2026-10-23: md5 of `href`
equals `hash` for all 16,882 bookmarks. The id is therefore derivable by anyone from
the URL alone: take the URL exactly as saved, md5 it, keep the first 12 hex characters
(unique across the corpus). Three consequences:

- **Lookup without a database.** A page or bookmarklet can compute the id in the
  browser and fetch `/links/<id>.json`; a 404 means "never saved". WT Builder's
  `get_item` can form the permalink the same way.
- **Editing a URL in Pinboard changes its id.** The sync detects a vanished hash and a
  new one with the same title and date, writes an alias, and the old permalink
  redirects. The same mechanism handles the 43 saved-twice groups.
- **The saved URL is the key, not a normalised one.** Normalisation is for joining
  (issues, note mentions, cites), never for the id.

**Pinboard's own web ids are something else.** Jamie pasted a page of the account on
2026-10-23. Its bookmark permalinks (`b:97f129a3300b`), its archived-copy links
(`cached/97f129a3300b/`, the same id) and its "N others saved this" pages
(`url:` plus 40 hex characters) were tested against five known links: none is md5,
SHA-1, SHA-256, SHA-512 or RIPEMD-160 of the saved URL or of any obvious variant
(scheme dropped, www dropped, trailing slash either way, lower-cased, http), with or
without the username, nor the API's `meta` field, nor a hash of a hash. They are
private ids. So:

- Linking Things ids are md5-based and ours; they are not Pinboard's `b:` ids, and
  the two never need to agree.
- A record cannot link to its exact Pinboard page from API data, and it does not
  try: no page sends a reader to Pinboard (Jamie, 2026-10-23). "Elsewhere" on the
  record is the Wayback copy and the record's JSON and Markdown twins.
- "N others on Pinboard" (3, 8, 13, 40 on the pasted page) is a connection to the
  Pinboard commons the API does not expose; it stays out unless the archive export
  carries it.
- The archive export may name each bookmark's folder by the `cached/` id, which is
  the `b:` id. If it does, the mapping arrives free, as data (still no link to
  Pinboard on the record); check on the day the archive lands.

Also confirmed from the paste: Pinboard's web pages show times in US Central
(12:35:06 on the page is 17:35:06Z in the export), and the API is UTC; the `☑` beside
a title marks an archived copy, so the archive's coverage can be read off the page
but not the API.

### The record page

The link is the hero. Its title is the destination link, printed with the host and
the date saved (US Central). Under it:

- **What Jamie wrote.** The note rendered from Markdown. Links inside it that point at
  other saved links become record links. Excerpts stay visibly quoted.
- **Appears in.** WT350, Notable, with a link to the issue; blog posts and episodes
  that link it, from the Librarian.
- **About the page.** Description, author, published date, language, reading time,
  the feed it advertises, first and latest Wayback capture.
- **Connections.** Same host; same issue; mentioned by other notes; cited by (saved
  pages whose own links point here); cites (where this page links, among saved
  links); same topics; similar; saved the same week.
- **Elsewhere.** The Wayback Machine's copies, and the record as JSON and Markdown.
  Nothing on any page names Pinboard: "nobody needs to know pinboard exists" (Jamie,
  2026-10-23).
- **Kudos.** A Tinylytics kudos button keyed on the permalink, the POAP site's
  per-drop pattern, with its public count beside a heart (`design/tinylytics.md`).
  Jamie, 2026-10-23: "The kudos button (let's use that name instead of like) is of
  course public. That is how that feature of tinylytics works."

**The layout** (built 2026-10-24 from a design canvas Jamie approved: "the little
graph is amazing.. love that. build this"). The hero is three lines: the title as
the destination link, the URL with its host in weight, and one saved line (weekday,
date and Central time, an "In WT350" chip per issue, Kudos). The note follows with
no heading, because it is the body of the page; only an excerpt is labelled ("From
the page", with the 2007 to 2016 caution and the host under the quote). A note of
one paragraph under 280 characters is set larger, so a short remark is not lost
(Jamie confirmed the 280, 2026-10-24). Pages and feeds show a title without the
site's name on the end ("Social RSS | Seth's Blog" is "Social RSS"; rule in
`src/lib/titles.ts`), and a saved time that is made up (on the hour exactly, or a
second many links share, like the 67 an import stamped on 2010-12-05) is shown as
the date alone; both were Jamie's yes on 2026-10-24. The twins, the data and the MCP
server keep the title and time exactly as saved.
Search engines index a record only when it holds Jamie's words (a note in his
voice, or mixed) or ran in a Weekly Thing, and a host page only when it lists more
than one link. The rest (about 8,100 records and 5,800 hosts) carry `noindex,
follow` and stay out of the sitemap (`unindexed` in `data.ts`); readers, the site's
search and the MCP still have every one. Jamie, 2026-10-24: "there isn't enough
for a crawler to get any value".
"About this link" (`src/components/RecordFacts.astro`) is one card of rows, each
shown only when it has something to say: Weekly Thing (the issue, its section, the
link's place in it, the send date and how long after saving), Site (the host's
home page title, its links per year from the host's first year to the newest year
with this link's year marked, from `hostYears` in `data.ts`, its first feed and when
its domain was registered), Kind, Archive (the Wayback count and span, and when the
first capture fell against the save if within a month), and the twins. Beside a
note or a facts card it is a column; with neither it runs across the page as a band.
What connects the link (also saved as, saved twice, mentioned by, more from the
host, saved the same week) sits below a rule in two quieter columns.

A record stands on its own: the title, the note, the page facts and the Wayback link
are what was saved, whatever the destination does later. Links are not checked, and
no page says whether a destination still works: "You don't need to validate the
links. They just are." (Jamie, 2026-10-23).

### Links that are nothing but a link

3,601 public links (22%) have no note: 31% of those saved before 2015, 5% to 13%
through the WT Builder years, and rising again in 2025 (350 of 1,076) and 2026, where
a link saved and not published stays bare. The 18 `_exclude` links are the newest
case: WT Builder's mark for "public on Pinboard, kept out of the issue", all from
2026, two with notes. Jamie, 2026-10-23: include them, but "it would be odd for them
to have a landing page".

The record is a card that scales with what is known, never a landing page with
nothing on it. For a bare link the card is: the title as the destination link, the
host and the date, then only the rows that have content: appears in, page facts once
enriched, same host, saved the same week, cites and cited by, nearest neighbours. No empty "What Jamie wrote" heading, no filler. The
permalink exists because the JSON twin, the Librarian source and the tombstone all
need a unit to hang on, and because a bare link still has neighbours, which is the
point of the site.

The alternative, kept open: bare links get no HTML page, only the JSON twin, and
search results, host pages and year pages send them straight to the destination. It
costs consistency (two kinds of result row) and loses the connections for a fifth of
the corpus. The spike renders both and the decision is made on screenshots. Either
way the search filter "has a note" exists, off by default.

### Search

Pagefind, as on nnxyz, Weekly Thing and the POAP site. The index is written after
the Astro build over the record pages only. Indexed text: title (weighted highest),
note, and the page's own description (its meta description, a fact it publishes
about itself). Nothing from an archived page body, pending what the archive holds
(Jamie, 2026-10-23). Metadata per result: host, date, issue, topics, kind.
Filters: topic, year, in-WT, has-note, kind. Sort attribute: date. Pagefind documents under
300 KB of network per search on a 10,000-page site and a goal of tens of thousands of
pages; 16,882 records is inside that, and the spike measures it. Host is a search
term, not a filter (7,259 filter values would bloat the filter index). The nnxyz
lesson applies: Pagefind 1.5 fuzzy-matches metadata, so exact filtering is done
client side.

Google's grammar works: `site:macstories.net`, `year:2019`, `wt:300`, `topic:dns`,
`kind:video`, quoted phrases, and `-` to exclude, parsed in a few lines of client
code into Pagefind filters. `/` focuses the box; arrow keys walk the results.

**Suggestions, built 2026-10-24** (Jamie: "Could we do anything fancy in the search box
by detecting 'site:', 'year:' parameters and then offering typeahead?"). The box is an ARIA
combobox (`src/scripts/suggest.ts`, deciding in `src/lib/suggest.ts`, the word at the
cursor read by `tokenAt` in the grammar). `site:kot` suggests kottke.org with its count:
the host itself, then hosts it starts, then any part of a host (`site:verge` finds
theverge.com), most links first. `year:`, `kind:` (by kind or title, `kind:videos`) and
`wt:` (by number or title words, `wt:otto`) suggest what there is. A plain word offers the
operator it starts to spell (`si`), and the year, issue or site it names (`2012`, `WT352`,
`kottke` for a site with more than one link), as an offer, never a rewrite. An empty box
shows the four operators on a click or the down arrow, never on its own. While the list is
open the arrow keys move through it, Enter or a click takes one, Escape closes it; closed,
the arrows walk the results as before. A half-typed operator (`site:kot`, `year:20`) holds
the results where they are until its value names something real; Enter searches anyway.

The counts are the build's, from `/search/suggest.json` (fetched on the first keystroke,
about 71 KB gzipped, every host included). A site's count takes in the hosts under it, as
`site:` does (youtube.com counts m.youtube.com), and the year in the box or the year menu
("42 links in 2012"); a year's count takes in the site in the box ("45 links from
kottke.org"); a site or a year with none there is left out. Each site's row carries small
bars of its links by year, 2005 on the left, the counted year marked, and the same in words
for a screen reader (built 2026-10-24; Jamie: "Approved: build links.thingelstad.xyz site:
suggestion sparkline and per-year counts"). Anything else that narrows the search (words,
`-word`, `wt:`, `kind:`, the in-a-Weekly-Thing and has-a-note boxes) makes a count say "in
all" ("917 links in all" beside `kubb year:2019`). Counts scoped to the words already typed
were measured and left out: Pagefind's filter counts, loaded with
`filters()`, count a phrase as either word (`"open web"` claimed 21 links in 2008 where
none match) and know nothing of `site:` or `-word`, so they disagree with the results on
the same page.

**Live results on the home page, built 2026-10-24, replaced 2026-10-31** by the sky's
Find (section "The sky", "The front page"), which lights stars by their titles and sites
in the browser instead of asking Pagefind. As it was (Jamie: "Approved: build
links.thingelstad.xyz search typeahead PR 2, live results on the home page"): the home
box was the same combobox (`src/scripts/home.ts`): its suggestions came first, then, once
the box holds a word of three letters or a site and the word at the cursor is finished,
the first five links that match (title over host and date, each a link to its record),
then a row for all of them on the search page ("All 46 links", or "Up to" once the exact
check has dropped one, as on `/search/`). Down and Enter open a link's record; Enter with
nothing chosen searches on `/search/`, and without JavaScript the box is the plain form it
was. Pagefind loads on the first such search (`src/scripts/pagefind.ts`, shared with
`/search/`), never with the page. A word Pagefind does not know shrinks to a prefix and
brings up every link that has it (199 for `xqzvjj`), none of them real matches; `/search/`
checks them all, the home box only the closest 25, and says so to a screen reader ("No
close matches") rather than "No links match".

**Preview pane, built 2026-10-24** (Jamie: "Approved: build links.thingelstad.xyz search
typeahead PR 3, result preview pane"). On a screen 60rem wide or more, `/search/` has a
pane beside the results (`src/scripts/preview.ts`, deciding in `src/lib/preview.ts`). It
shows the first result when results come, then the one moved to: the arrow keys, or a
pointer resting on a result. The title, host and date are the search's own and show at
once; the rest comes from the record's JSON twin (about 4 KB): its kind and a chip for
each issue that carried it, the note as the record renders it ("From the page" for an
excerpt), and what connects it in the record's order, three to a group, with the group's
page (or the record) for the rest. The note is markdown-it's reading of it, the build's
own set-up in `src/lib/markdown.ts`, built as elements and text (`noteTree`), never parsed
as HTML; `tests/preview.test.mjs` checks every note comes out as its record renders it,
record links included, and that every attribute it sets is one the pane lets through. The
module and markdown-it with it (about 43 KB gzipped) load the first time a wide screen
shows a result; a narrow screen has no pane and asks for none of it.

Results open the record, not the destination. The destination is one click away on
every record and marked on every result. The record is the product (the connections
live there); a Google-style jump to the destination would make the site a redirect
service.

### Statistics

Jamie, 2026-10-23: "a stats page that shows linking volume along a number of
interesting dimensions". Computed at build from the data module, drawn as SVG at
build (no chart library at serve time), each chart with its table beside it for
readers and machines. Dimensions, all from data already in hand:

- Links per year and per month, 2005 to now, with the Weekly Thing's share of each
  year once issues began (2017).
- Per weekday and per hour of the day, in US Central: when Jamie saves.
- Notes versus bare links per year, and note length per year (the voice shift from
  excerpts to commentary shows here).
- Hosts: new hosts per year, the top ten hosts per year as a bump chart, and hosts
  that stopped (last link before a cutoff).
- The web's shape: http versus https by year, top-level domains, URL length, the
  share of links on the ten largest hosts (concentration) by year.
- The Weekly Thing: links per issue over time, sections, the share of a week's saved
  links that were published (the cutting-room floor, in aggregate).
- Once enrichment lands: domains that changed hands (RDAP); once topics land, topics
  by year.

The home page's count (the links in the index and the years they span) is the first
row of this page. The dataviz skill
is loaded before any chart is drawn, so the charts read as one system in light and
dark.

## The data layer

Three layers, three owners, the Things I've built shape.

| Layer | Where | Nature | Who writes it | Cadence |
| --- | --- | --- | --- | --- |
| Mirror | `data/links/<yyyy>.json` | Pinboard's fields for public bookmarks, verbatim: id, href, title, note, time, tags, hash, meta | `npm run sync`, never a person | Nightly, 00:30 Central on the Mac (`tools/nightly.sh`) |
| Enrichment | `data/enrichment/pages/<yyyy>.json`, `data/enrichment/hosts/<a-z0-9>.json` (shards, docs/DATA.md) | Facts observed about the page and the host | `tools/enrich_hosts.py`, `tools/enrich_pages.py`, never a person | Nightly slices, incremental |
| Derived | `data/derived/issues.json`, `topics.json`, `neighbors.json`, `graph.json` | The joins and the model outputs, each stamped with its method and version | `npm run join` (the issues join); topics and neighbours when built | On every sync; topics and neighbours for new links only |

Rules:

- **Pinboard is the source of authority for the bookmark.** Title, note, date, tags
  are read from Pinboard and never edited here; edits happen in Pinboard or in WT
  Builder, which writes back. The site never writes to Pinboard. A bookmark deleted at
  Pinboard leaves at the next sync; its id goes on a tombstone list so the old
  permalink says so instead of 404ing (Jamie's call, section "Decisions").
- **Nothing private enters `data/`.** The sync drops `shared: no` before writing.
  `npm run validate:data` fails if a private bookmark, a credential, or an
  unexpected field appears. The raw export in `pinboard/` is gitignored (done today)
  and holds the 358 private bookmarks; it never leaves this Mac. The line is
  Pinboard's own: everything the site publishes is already public at
  pinboard.in/u:jthingelstad.
- **`links.db` is a view, not the truth.** `npm run db` builds a SQLite file
  from the JSON (built: links, hosts, issues, appearances, host_facts, wayback, facts
  and meta; topics, link_topics and edges join it with phase 3) and publishes it for
  download. The Astro build reads the JSON itself, not the file: `data/links` and
  `data/derived` through `src/lib/data.ts`, the only place URLs are formed, and
  `data/enrichment` through `src/lib/enrichment.ts`, which keeps the facts and drops
  every liveness field before a page sees it.
- **Every derived value names its method.** `topics.json` records the vocabulary
  version, model and prompt hash; `neighbors.json` the embedding model; `graph.json`
  the edge types and their sources. Re-deriving is cheap; silently mixing methods is
  not.

## Connections

The graph is the point of the site. Edge types, their source, and when they arrive:

| Edge | Source | Coverage today | Phase |
| --- | --- | --- | --- |
| appears in issue | weekly.thingelstad.com front matter; the Librarian for blog and podcast | 6,465 links, 354 issues | 1 |
| same host | the URL | every link | 1 |
| saved the same week | `time` | every link | 1 |
| mentioned by (a note links here) | URLs inside notes | 202 edges | 1 |
| saved twice | normalised URL | 43 groups | 1 |
| cites / cited by | outbound links of the archived page copy, matched to saved URLs | unknown until the archive is parsed; the richest source of real hyperlink structure | 2 |
| same topic | topics | every link | 3 |
| similar | embeddings of the title and the note (the title and the URL's words when there is no note), top 10 kept per link | every link (spike 2026-10-30) | 3 |

The "cites" edge is the homage made concrete: the actual hyperlinks between the pages
Jamie saved. It needs the Pinboard archive (section "The archive"), which has not
arrived. Phase 1 ships the edges that need no new data; the record page and the graph
file are shaped to accept the rest.

### Nearest neighbours

Jamie likes this one. Every record shows its five nearest neighbours under "Nearest in
meaning", built 2026-10-31 on Jamie's line ("Approved: add the five nearest-in-meaning
links to every Linking Things record page"). Each row is the site's usual one, so the
reason is beside it already: the host, the year and the Weekly Thing chip show a shared
site, year or issue, and a row that shares none is the interesting case, two links
from different years and hosts that are about the same thing. A link to the sky with
all ten follows. `validate-site` holds each record to its star's first five, nearest
first. The top ten per link are kept with its star in `data/derived/sky/<yyyy>.json`,
under a head that names the model and the text recipe's version (`docs/DATA.md`, "The
sky"). No runtime cost: the page is static and the neighbours are text.

**Our own vectors.** Linking Things embeds its links itself rather than reading the
Librarian's. The Librarian's links corpus puts the date, the host and the issue in the
header of every text it embeds, which pulls a link towards its own year, site and
issue, the connections the site already shows; and the Librarian depends on Linking
Things, never the other way round (its `AGENTS.md`). Same model, different input:

- **Text.** The title (a trailing " | Site" of 30 characters or fewer trimmed) and the
  note, cleaned: Markdown links reduced to their words; bare URLs, blockquote marks and
  HTML tags dropped; at most 1,800 characters. A link with no note gets its title and
  the words of its URL's path, junk segments dropped, at most 20 words. No date, host or
  issue goes in.
- **Model.** `cohere.embed-english-v3` on Bedrock, 1,024 dimensions, `input_type`
  `clustering`, batches of 96, the `cloud-engineer` identity on the Mac. All 16,558
  public links were about 1.3 million tokens, about $0.13 (2026-10-30).
- **Neighbours.** Cosine similarity, the top ten per link, skipping the link itself and
  a second save of the same URL (same host and path), which would otherwise be every
  saved-twice link's first neighbour.
- **Upkeep.** The nightly job embeds each new link, and each link whose title or note
  changed, and works out only the lists that can have changed: the new and edited
  links' own, any list that held an edited or removed link, and any list a new link now
  beats the tenth place of. That gives exactly what recomputing every list would
  (checked against it, 2026-10-30) in a few seconds. A link made private leaves every
  list the same night, even when Bedrock is down. Everything is embedded again only
  when the model or the text recipe changes. The vectors (68 MB) stay on the Mac, out
  of git, in `~/Library/Application Support/links.thingelstad.xyz/vectors/`; they cost
  $0.13 to make again, so they need no backup.

**What the spike found** (2026-10-30, every public link, shown to Jamie as a private
prototype; nothing reached the site):

- Of each link's five nearest neighbours, 77% share no site, year or issue with it,
  and 33% were saved five or more years apart. The neighbours are mostly connections
  nothing else on the site makes, which is the point of them.
- Read by hand they hold up: "From the Hyperlink to the Stream" (2018) sits beside
  "How We Lost the Web" (2013), Jack Cheng's "The Slow Web" (2012) and "An Ode to
  Links" (2026).
- The 4,011 links with no note stand on their title alone and land less surely; a
  short or generic title gets a loose neighbourhood. Proposed, not approved: text from
  the Wayback Machine's snapshot nearest each one's save date (section "The archive"),
  used only as input to its vector and never shown. Never a crawl of the live page.

Hosts and topics have neighbours too: hosts whose links share topics, topics that
co-occur. The POAP site's `/network/` page is the precedent for one graph view over
the whole corpus; section "Inside the graph" is where that is going.

### Inside the graph

Neighbours on a record are a list; the graph they make is something to move through.
The spike drew it two ways: a ring of the ten neighbours around the current link, and
a map of every link, placed so links that say similar things sit close, with topic
names on it and the reader's path drawn across it. Jamie, 2026-10-30, on the map: "I
love the giant graph on the bottom! Feeling like we are 'inside' that navigating around
is what I had in mind", then "yeah… this is the direction".

- **The experience.** You are inside the graph, standing on one link with its
  neighbours around you, and you move from link to link; the view goes with you, and
  where you have been stays drawn as a trail. The trail is the memex idea of section
  "Ideas beyond the brief" arriving from the reader's side; a named trail could start
  as one.
- **The map.** The vectors flattened to two dimensions: PCA to 50, then UMAP (cosine).
  Distance on it is only roughly meaning, and two neighbours can land far apart where
  the flattening tears, so neighbour lines come from the vectors, never from the map.
- **The bar is delight.** Jamie, 2026-10-30: "we can reason on how to make the visuals
  even more compelling and feel even more immersive", and "I think it requires a
  different approach than where we started." The prototype is evidence, not the design.
- **No lookups.** A label sits on the thing it names. No numbered markers with a
  numbered list beside them to decode (Jamie, 2026-10-30: "we should avoid lookups like
  maps with numbers and then the numbers being listed on the side").
- **A design spike settled the visuals** (2026-10-30): three concepts, rendered on
  every public link. Atlas, a flat map with names that come up as you near them; Doors,
  one link at a time in big type with its neighbours as doors out and the map behind;
  Sky, every link a star in three dimensions that you fly through. Jamie: "my gosh --
  these are all so good. I think I like Sky the best…". Sky is built (below), and Doors
  is its view on phones.
- **Serving.** The prototype ran from one static file of every public link with its
  place, topic and ten neighbours (5.5 MB), so it fits "serving runs nothing". Jamie,
  2026-10-30, is open to more: "if we need a server to do it we can explore that for
  sure". The file's size is the number to watch.

### The sky

Jamie, 2026-10-30: "It is also just really impressive… I wonder if the time could be
used to determine things are further back or forward… like if the years were a macro
Z-index… I also think Sky would have a really cool "auto" mode where I hit "play" and
you fly and jump around. Approved: build Sky into links.thingelstad.xyz, with a fixed
star layout and Doors as the phone and no-WebGL view".

- **Where.** `/sky/`, a page of its own; `/sky/#<id>` opens on one link, and each
  record page links to its star.
- **Two layouts.** Meaning: every link in three dimensions, links that say similar
  things close together (the vectors, PCA to 50, UMAP to three). Time: meaning flattened
  across the screen and the day saved as depth, 2005 farthest and the newest nearest,
  so each topic is a tube through the years and its name rides the tube where most of
  its links fall. A switch moves between them, and the stars fly from one place to the
  other.
- **The layout is fixed.** A star never moves. Both layouts were made once, from the
  vectors, by `tools/one-shot/sky_layout.py`; the nightly places each new link beside
  its nearest neighbours in both, and an edited note changes a link's neighbours but
  not its place. A topic keeps its links the same way. Only new vectors (a new model or
  text recipe) make the sky again, every star at once, as a new layout version.
- **Play.** Press play and the sky flies itself: from a link to one of its neighbours
  not yet visited, the far ones first, resting a few seconds on each, and every few
  hops pulling back and crossing to another constellation. Any touch, key or click
  hands the controls back. With reduced motion it steps from link to link without the
  flight. **Full screen** (2026-10-31, Jamie: "It begs for a full screen option to use
  as a screen saver"), the button beside Play, fills the screen with the sky alone and
  plays: while it flies the bar and the pointer go until the mouse moves, the screen
  is kept awake where the browser allows, and the trail keeps its last 60 stops.
  Escape or the button leaves.
- **Names on things.** Topic names float at their densest point, as they are written
  and light (not in capitals: Jamie, 2026-10-31, "all caps seems odd"), and the titles of the
  stars nearest the camera come up beside them as you approach (Atlas's labels). The
  ten neighbours carry their titles beside their stars, or wait at the edge with an
  arrow when they are out of view. No lookups.
- **Reading.** Choosing a star opens Doors' big-type card on it: the title, site, day,
  note and issues, its neighbours as doors, and the way to its record page.
- **Phones and no WebGL.** The same address shows Doors: one link at a time, its
  neighbours as doors. On a wide screen each door stands on the side where its link
  lies on the Time map, drawn flat behind; on a phone they are a list under the page,
  with no map. It is the view on a small screen or where WebGL is missing; a wider
  screen with WebGL can switch to it and back, keeping the star and the trail. Doors
  is night, as the sky is, with a line under the bar saying what it is (Jamie,
  2026-10-31: "it is jarring that it goes from a dark background to white… it should
  be a dark background and it needs an explainer").
- **Built from the site's own files.** One static file of stars (ids, titles, sites,
  days, topics, places, neighbours; no notes, which come from the link's JSON twin when
  its card opens), drawn with WebGL directly: no library, nothing from another host.
- **As built** (2026-10-30). `src/scripts/sky.ts` loads `/sky/stars.json`, keeps the
  walk (the star in view, the trail, the stars visited), finds a link by its title and
  picks the view; `sky-gl.ts` is the sky (WebGL 1, one point per star, the morph in
  the shader, Play), `sky-doors.ts` is Doors, and `sky-card.ts` the card both show.
  The arithmetic they share is `src/lib/sky.ts`, with its tests. A year is ten units
  of depth, about the layouts' width over the 22 years, and in the morph each star sets
  off by its own time, so the years peel away in order and arrive together. Beside a
  door's year and site, a reason when there is one: the same issue, or the same site.

#### The front page

Jamie, 2026-10-31, after the Claude Design session on the sky as the landing: "I love
A, the sky is the site… The lenses are amazing… love that we still have the bar charts
too. Super important that lenses update the URL so they can be shared", then "Approved:
build Linking Things direction A in three phases (sky landing, lens pages at their own
URLs with on-this-day and topic lenses, sky share cards after previews), Sites as the
word for Hosts, quote of the day in the whole-sky card".

- **Phase 1, the landing (built).** `/` is the sky, standing back over all of it, with
  no star in view (`/sky/` still opens on the newest link with a note). The bar is a
  glass panel: the wordmark, Find, Meaning and Time, Play, and the ways in. The whole
  sky's card, where a star's card goes, says what the sky is, carries the quote of the
  day cut to two lines (a click opens the rest), the lens chips (On this day, which the
  page's script points at the reader's own today in Central, the latest issue, and
  Topics), Surprise me and the newest links. A
  star's card has a way back out to the whole sky, or to what Find lit. Phones and no
  WebGL get Doors, on the newest link with a note, with Surprise me in the bar.
- **Find.** Typing lights the stars whose titles or sites have the words (a word of
  three letters or more starts a word, a shorter one is the whole word, a quoted one
  whole; `site:`, `year:`, `wt:`, `kind:` and `-word` as on `/search/`), in a warm white,
  with the titles of the best beside their stars and the camera taking in where most of
  them lie. Under the box come the search box's own suggestions, the best five links
  (whole-word title matches first, then the newest), and a last row taking the words to
  `/search/`, which reads the notes too. A link chosen there opens on the sky. The card
  says how many and the years they span. Find works in the browser, not through
  Pagefind: lighting hundreds of stars would mean a request for each.
- **The address is what is on the screen.** `?q=` what Find holds, `?view=time` the Time
  layout, `#<id>` the star in view. A star's card links to its own page, which is a
  lens.
- **Two files.** `/sky/places.json` (where the stars are: layout, day, note, topic,
  both layouts' places, topics, families; about 180 KB gzipped) loads first and the sky
  draws from it; `/sky/stars.json` (their names: ids, titles, sites, kinds, neighbours,
  issues; about 960 KB) follows, and Find, the cards, Play and Doors wait for it. Both
  carry the layout version, and `validate:site` checks they agree.
- **Sites.** Hosts are Sites to a reader everywhere they are named; the URLs keep
  `/hosts/`.
- **Phase 2, the lens pages (an issue, a year, a site, a kind, a link, a topic and a day built).** Each
  is its own page at its own URL: the page in a night panel on the right, the sky
  filling the window to its left and staying as the panel scrolls (on a phone, a strip
  of sky above the page; across turns it, up and down scroll the page). The sky lights
  what the panel lists (a kind's newest thousand, as its page does), or on a link's page
  stands on it with its ten nearest round it; a year and a day open in Time. A gold chip at the
  foot of the sky names the lens, with × back to the whole sky, beside the lenses either
  side (the issue before and after, the year before and after, the day before and after,
  the two topics nearest).
  A topic's name on the sky opens its page there, as a star does. The bar is the front
  page's, its ways in marking where the lens belongs; no Doors, Play or full screen
  there, and no card, since the page is the card. Choosing a star opens its page. Find
  lights its words over the lens, and cleared gives the lens back; the address keeps
  `?q=`, and the layout when it is not the lens's own, never a star.
- **A lens is a whole page.** Moving between lenses loads the page, so Tinylytics
  counts it, the facts card and Kudos start as on any page, and the back button is the
  browser's. The sky stays one sky across them: where the camera stood is kept for the
  tab (sessionStorage), and the next page's sky opens there and flies to its own lens.
  The places revalidate with an etag and the scripts are immutable, so a second lens
  costs a 304. Layout's `lens` marks `<html>` before anything draws, so the page opens
  at night beside the sky rather than turning into it; without the script or WebGL, or
  when the stars do not load, the page is as it always was, with the site header.
- **The year in bars.** A year's page opens with its bar charts ("love that we still
  have the bar charts too"): the links saved each month, and the topics and sites
  most saved that year, each a link. They are HTML, not the statistics page's SVG,
  so their text keeps its size in the narrow panel and on a phone; the same in the
  plain page.
- **Phase 3, the sky cards (built 2026-10-31).** Jamie saw the previews and approved:
  "Approved: build Linking Things sky cards (a sky layout on cards.thingelstad.com, then
  og:image on every lens page), counts on issues and finished years only, the whole-sky
  card on the front page and /sky/". Each lens page's `og:image` is its own card from
  cards.thingelstad.com's `sky` layout: the sky the front page opens on, the links the
  page lists lit in gold and the view turned toward them, the page's kicker and name on
  the left over the night, and a count only where the number is fixed (an issue's links,
  a finished year's). An issue's card reads "Weekly Thing 354 · October 24, 2026" over
  what it was about, or "Weekly Thing 50" over its day when it was titled only with
  that. The front page and `/sky/` share the whole-sky card, "Every link since 2005"
  over "Linking Things", nothing lit; `/topics/` is the whole sky too. A record keeps its
  link card; About, Search, Newest and Stats keep `/share.jpg`. The card maker reads the
  page's h-feed and draws over `/sky/card.json`.

## Topics

Nothing to inherit: no tags, and the Librarian's nine clusters are per issue and too
coarse for 17,000 links (its 776 extracted topics are entity names, many noise).
Topics come from the same vectors as the neighbours (2026-10-30; the earlier plan, a
model-proposed vocabulary with every link classified into it by a model, is replaced):

1. **Cluster.** k-means over the vectors, about 100 topics; the spike's held 33 to 353
   links, median 162. A link has one topic. One that sits between two shows between
   them on the map, and its neighbours cross the line.
2. **A model names them.** A model batch reads each topic's most central titles and its
   top hosts and names it. In the spike they were named by hand from the same evidence,
   to see whether names read well: "AI agents", "The small web", "How we lost the web",
   "Kubb and games", with a few catch-alls ("Miscellany", "Bare links, mixed") that show
   where the clustering gives out. The model's names stand. Jamie, 2026-10-23: "it
   isn't realistic for me to prune it. i think you should go with what the model comes
   back with." The first vocabulary's names are the spike's, checked again by Claude
   against the same evidence on 2026-10-30, and they live in `content/topics.md`: eight
   families (the groups that share a colour in the sky), each topic a `- <id>: <name>`
   line under its family. A word can be changed there by hand and nothing else moves
   but the topic's page, whose address is its name as a slug; a missing, repeated or
   unknown topic, or two names with one slug, fails the build with its line.
3. **A name sits where its topic is densest** on the map (the member with the most
   topic-mates close by), not at its average, which can fall in empty space or on
   another topic when the map splits a topic in two.
4. **Topics hold still.** A new link joins the nearest topic centre (the mean vector of
   its links), and an edited one keeps its topic. Topics are made again only with the
   vectors (a new model or text recipe), with the sky's new layout version in
   `data/derived/sky.json`, and named again, so a topic's URL does not move under a
   reader.
5. **Topic pages** list links newest first, show neighbouring topics, the hosts and
   issues most present, and a feed. Built 2026-10-31 as lenses (section "The sky").

Naming 100 topics is one small batch, cents. Jamie accepted model cost at ingestion and
build on 2026-10-23; none of it reaches serving. The key is `CLAUDE_API_KEY` in the
Mac's `.env`, next to the Pinboard token (an `OPENAI_API_KEY` sits beside it, unused
for now); the derive step runs on the Mac and CI never holds it. Every bulk pass goes
through the Message Batches API (Jamie, 2026-10-23: "make sure to use the new bulk
methods to get massively lower costs").

**The archive gate is lifted** (2026-10-30). Topics and neighbours used to wait for the
archive export (Jamie, 2026-10-23: "If all we have is a title and a URL it is hard to
do much with it"). The export never arrives (section "The archive"), three links in four
have a note to embed, and the spike showed the neighbours hold up without it. Jamie,
2026-10-30: "Approved: write the neighbours and map design into Linking Things
DIRECTION.md and lift the Pinboard archive gate".

## Enrichment

What to collect, and from where. All of it is observation, none of it editorial.
And none of it judges a link. Jamie, 2026-10-23: "You don't need to validate the
links. They just are." So no page says whether a destination works, shows a status
or a redirect target, or counts the alive and the gone. The liveness part of the
page tool exists and is not run for the site; nothing is built from it.

**Per link** (`data/enrichment/pages/<yyyy>.json`, keyed by id; the Wayback part is
built and was sampled 2026-10-23 on 150 links. The liveness part was built and
sampled the same day, 114 alive and 36 dead with about 7 bot walls, before Jamie's
rule above; it stays in the tool and the contract, unused):

- Liveness (status now, final URL after redirects, checked-at) is in the contract
  and the tool and is not run: the site shows nothing from it.
- Page facts: HTML title, description, canonical, author, published date (meta tags
  and JSON-LD), language, word count and reading time, the feeds it advertises
  (`rel=alternate`), the outbound links. From the archived copy where we have one,
  else a live fetch.
- Wayback: first capture, latest capture, capture count, from the CDX API at the
  6-second pace Things I've built learned (bursts get the IP blocked), spread over
  nightly runs.
- Pinboard archive: when Pinboard archived it and how large the copy is, from the
  archive manifest.

**Per host** (`data/enrichment/hosts/<a-z0-9>.json`, keyed by host; DNS, HTTPS and
RDAP are built and were run on the 69 hosts with 25 or more links: all resolve, 66
have RDAP, none was registered after Jamie's first link, and tech.mn is parked, which
the CNAME showed and RDAP could not):

- DNS: A/AAAA, CNAME target, NS, whether MX exists, resolves or not, checked-at.
- HTTPS: reachable, redirects http to https.
- First and latest link saved, link count (derived, but handy here).
- Open-web signals from the home page: feeds advertised, h-card, rel=me, a
  Webmention endpoint. On brand for this site.
- RDAP, explained: the Registration Data Access Protocol is the successor to WHOIS, a
  public JSON API each registry runs (Verisign for .com) that returns a domain's
  registrar, registration date, expiry, status and name servers. No key, rate
  limited. What it adds here is the domain's age ("registered 1996") and whether a
  dead host's domain has since expired or changed hands, which is how a link saved in
  2009 comes to point at a spam site today. Recommended for hosts with five or more
  links (428 hosts, 7,263 links) in phase 2, not for all 7,064. Jamie declined it for
  Things I've built on 2026-10-18; this is a different site with a different reason.

Pacing: one request per second with a named user agent, incremental by checked-at,
so a first page-facts pass is hours and a weekly run is minutes. Steps that read
the 70 GB archive run on the Mac; DNS, RDAP and Wayback can run anywhere.

## Special hosts and kinds

Jamie, 2026-10-23: "some sites might appear enough to get special treatment". The
corpus is concentrated enough for that to pay: 218 hosts have ten or more links and
together hold 7,263 of them (44%). Measured 2026-10-23, public links:

| Host or kind | Links | Treatment |
| --- | --- | --- |
| YouTube (youtube.com, youtu.be) | 287 | The video id is the key, so one video saved under two URL forms is one record. Title and channel from oEmbed (no key). A thumbnail fetched at build and stored with the site, shown as a click-to-play facade; the click loads the `youtube-nocookie.com` embed. No YouTube script until the visitor asks for the video. |
| GitHub (github.com, gists) | 256 | A repository card: description, language, stars, license, archived, last push, from the REST API with the gh CLI's token on the Mac (`GITHUB_TOKEN`, exported by the nightly job). |
| Medium | 261 | Many moved to custom domains; the saved URL stands as saved. Author as the entity. |
| macstories.net, daringfireball.net, kottke.org, simonwillison.net, tbray.org, seths.blog, stratechery.com, scripting.com, lethain.com and the other personal sites in the top 50 | 50 to 240 each | These hosts are people. The host page names the author, the feed, and the span of years; together they are the blogroll (section "Ideas beyond the brief", OPML). |
| nytimes.com, arstechnica.com, techcrunch.com, theverge.com, theguardian.com, theatlantic.com, wired.com, bloomberg.com, economist.com, hbr.org | 45 to 204 each | Author and published date from page metadata; nothing more. |
| tuaw.com, gigaom.com, readwrite.com | 131, 115, 58 | Closed or changed hands. The host page says when the site closed; its records carry the Wayback link, as every record does. TUAW's domain was reported in 2024 to have been bought and refilled with generated articles under former writers' names: the case for RDAP. |
| Amazon | 142 | Mostly AWS pages (aws.amazon.com); only 3 are book pages with an ISBN-10 in the path (built, 2026-10-23). ASIN or ISBN from the URL; title, author and cover from Open Library; a "book" kind. Old affiliate tags stripped from the display URL. |
| Substack | 115 | A newsletter kind; feed discovery; author entity. |
| Vimeo | 64 | Same facade as YouTube, via oEmbed. |
| PDFs, arXiv | 57, 7 | A "paper" kind: page count and title from the file's metadata. |
| Wikipedia | 56 | The article's summary and thumbnail from the REST summary endpoint; an "article" card. |
| Twitter | 23 | Unviewable without an account; the record shows the title and the Wayback link, nothing else. |
| Jamie's own sites | 226 note links, plus direct links | Resolve to the Librarian source or the Thing, and link there. |

"Kind" (video, repository, book, paper, article, newsletter, podcast, page) is derived
from host and path and becomes a search filter and a browse page. Built in
`src/lib/kinds.ts`, first rule wins and "page" is everything else; on 2026-10-23:
video 351, repository 232 (GitHub's own sections such as /blog/ are pages), book 3,
paper 64, article 56, newsletter 122, podcast 6, page 15,690. The record names its
kind; when the facts tool has observed the page it shows a card (a video facade,
a repository or gist, a book, a Wikipedia article), and a host page shows its RDAP
and home-page facts. Each treatment is
one adapter in `tools/linking/adapters/<method>.py` with the same contract as the generic page
facts, so a host earns an adapter when its count and its API justify one; nothing
else in the build knows the host.

## The archive

Jamie's Pinboard archival account holds a copy of every saved page, about 70 GB on
2026-10-23. The download never finishes. Jamie, 2026-10-30: "I've attempted to get the
pinboard archive (75GB!) multiple times and it never returns." No support request is
filed yet. Topics and neighbours went ahead without it (section "Topics"); what still
waits is what only the archive holds: the cites graph from the saved copies, when
Pinboard archived each page, and the `b:` ids.

Proposed, not approved (2026-10-30): the Wayback Machine's snapshot nearest each link's
save date as the stand-in copy, read once for a bare link's text (section "Nearest
neighbours") and for the outbound links the cites graph needs. The rules below hold for
it as for the archive: data only, nothing from it served. Never a crawl of the live page.

Pinboard documents no export format; users describe a tar.gz with
one folder per bookmark holding the page and its assets plus a JSON manifest. The
loader (`tools/archive.py`) is an adapter: given the archive root, yield
(bookmark id, HTML path, manifest). Nothing else touches the layout, so whatever
arrives, one file changes.

Jamie, 2026-10-23: the archive "is just for data", nothing from it is served, "I
don't want us to be a Wayback Machine". So:

- The archive is read once per link for facts (title, description, author, published
  date, language, word count, feeds advertised) and for the outbound links, which
  become the "cites" graph. Facts are published; bodies are not.
- No excerpts on pages and none in the search index. If the archive turns out to hold
  something that changes this, it is a new decision, not a drift.
- The public copy of a page is the Wayback Machine, linked from every record.
- The 70 GB stays on the Mac. A private S3 snapshot (Glacier class, hash-pinned like
  nnxyz's datasets) is a backup choice, not a publishing one.
- First thing to check in it: whether folders are named by Pinboard's `cached/` id
  (the `b:` id) and whether any manifest carries the "others saved this" count.
  Either would add a connection the API cannot give (section "The id").
- Pinboard's own "search full text" over the archived pages stays Jamie's private
  tool; Linking Things does not replicate it.

## The Librarian

The pattern exists. Things I've built publishes `things.json`; the Librarian's sync
workflow snapshots it into `data/things/things.json`
(`pipeline/things/import_things.py`), and its corpus build makes one source per thing
(`thing-<id>`, `source_kind: "thing"`, chunk ids `thing:<id>:<n>`). The boundary rule
in the Librarian's `ALIGNMENT.md` holds here: this site publishes, the Librarian
ingests, and nothing here calls the Librarian at build or serve time. The one read in
the other direction is at derive time on the Mac, where the Librarian's link index
supplies the blog and podcast appearances for a record.

For links:

- **`links.json` is the ingestion surface**: `site`, `generated`, then `links` (id,
  url, title, note, voice, saved, host, kind, issues, topics, excerpt, page facts,
  connections), `hosts`, `topics` and `issues`. The importer drops `generated` and
  sorts, so an unchanged corpus commits nothing, as with things. Phase 1 builds it as
  the Pinboard-shaped mirror (`site`, `generated`, `count`, then `links` with
  Pinboard's fields, `permalink` and `kind`), beside `hosts.json` and `issues.json`.
  `kind` (`src/lib/kinds.ts`) joined the rows on 2026-10-23 for the Librarian to read
  (Jamie: "add kind to the links.json rows"); it comes after the Pinboard fields, which
  stay exactly as saved. Whether phase 4 adds the other richer fields to these rows or
  publishes them in a file of their own, so the Pinboard shape never drifts, is open.
- **The collection in parts** (2026-12-05, Jamie: "I think links.json should be split
  into multiples files with an index. It is too much data."). `/links.json` had reached
  11.2 MB, past the 10 MB CloudFront compresses. One part a Central year,
  `/years/<yyyy>/links.json` (`version`, `site`, `year`, `count`, then `links` with
  `/links.json`'s rows for that year, newest first), and the index,
  `/years/links.json`: `version` 2, `site`, `generated`, `count`, `first_saved`,
  `last_saved`, and per part, newest year first, `year`, `url`, `count`, `bytes`,
  `first_saved`, `last_saved` and `sha256`. A part carries no build time, so its hash
  moves only when its links do, and a reader fetches only the parts that changed. The
  parts read in the index's order are `/links.json`'s rows in its order
  (`tests/links-parts.test.mjs`, `tools/validate-site.py`). The parts are the way to
  read the collection, and `/links.json` is the same index (until the swap it held every
  link in one file, 11.2 MB at the end).
- **One source per link**, `link-<id>`, `source_kind: "link"`, dated by the saved date.
  Things are undated; links are not, so the date-anchored tools (`on_this_day`,
  `archive_lens`, `compare_eras`) reach twenty-one years of links. The chunk text is
  the title, the note, the excerpt and the appearances. The note carries its voice
  label, so `voice: "jamie"` keeps the commentary and drops the 2007 to 2011 excerpts.
- **The link index points at the unit.** The Librarian already resolves a URL to the
  issues, posts and episodes carrying it (`find_links`, 19,922 links). With links as a
  source, that index can name the `link-<id>` source, and `get_source` can attach the
  record's Markdown twin (`librarian://link/{id}`).
- **The Weekly Thing stays indexed, as the container.** Intro, journal, haiku, echoes
  and outro are issue-level text. The commentary on a link is the link's own note (WT
  Builder writes it to Pinboard), so the link carries the commentary and the issue
  cites the link; the blog carries the journal. Nothing leaves the corpus; what changes
  is which unit a question lands on.
- **Trigger.** A `links-published` dispatch from this repository's deploy workflow
  (planned for Things I've built, not done there yet), with the Librarian's weekly sync
  as the fallback.
- **Scope of the Librarian change.** `link` joins its `source_kind` enums, and 16,882
  dated sources change its index size and retrieval mix. That is a change in the
  Librarian's own repo with its own review, and the one scheduled model cost in this
  plan: embedding the week's new links, cents.

## Agents and the MCP

**Retired 2026-12-05.** The Librarian came to hold every public link (16,614 of
16,637 that day), so its server, the thingelstad.com MCP (then at
`https://librarian.thingelstad.com/mcp`; its own project at
`https://mcp.thingelstad.com/mcp`, with its own sign-in, since 2026-12-06), answers for them beside the blog, the
newsletter and the podcast: a call names `source_kind: link`, and a link's id there
is `link-<id>`, the same twelve characters as its page here. The links MCP's own
traffic was nearly all Sync's half-hourly probe (1,733 of 1,777 tool calls in the 30
days before), each one starting an instance that fetched all of `/links.json`. Jamie:
"Yep. Let's do that and see if can point any docs on linking things to the librarian
mcp." `/mcp/` is a page that says where to go; `docs/deployment.md`, "The retired MCP
server", has what was removed. The rest of this section is the record of why it was
built.

Jamie asked on 2026-10-23 whether "a static read-only MCP structure for this data set
with no authentication" is possible: "a set of static URLs that would allow Claude to
navigate this database in an effective way", and said "an MCP server is for sure going
to be in our future as a read-only interface on this."

**A static MCP does not exist, as a matter of protocol.** MCP's transport is JSON-RPC
over HTTP POST (`initialize`, `tools/list`, `tools/call`); a static host answers GET
only, and the older SSE transport needs a POST endpoint too. So there are two layers,
not one:

**The static layer, which is built.** It is what an agent with a fetch tool uses today,
and it costs nothing to serve:

- `/llms.txt` is the map: what the site is, the data files, the record shape, the
  pages. `/years/<yyyy>/llms.txt` is the full text in year-sized pieces (Jamie:
  "Trim. Probably by year").
- Every record has `.json` and `.md` twins at its own address, and `/links.json`,
  `/hosts.json`, `/issues.json` are the whole database in three files.
- The feeds, per site and per host, are the "what is new" interface.
- CORS is open for GET and HEAD, so a browser-based agent can fetch all of it.

The walk is: read `llms.txt`, then a year file or the parts in `/years/links.json`, then
record twins.
What it lacks is a word index: Pagefind's index is static files too, but shaped for
its own client. If agents turn out to struggle, a static term index (`/index/<two
letters>.json`, words to ids, built with the site) is the next step and still no
server. Not built until a real agent needs it; an agent that speaks MCP has
`links_search` now.

**The MCP, built and live 2026-10-24.** Jamie: "Let's build it", with search on the site's own
Pagefind index. A small, stateless, read-only server with no authentication at
`https://links.thingelstad.xyz/mcp`, on a Lambda Web Function (stack `links-mcp`,
`infra/mcp.json`). It was planned behind its own hostname, the pattern of the
thingelstad.com and Elixir servers; it is a path of the site's distribution instead,
which reaches the function through origin access control (the endpoint answers only
requests CloudFront signs), so there is no new certificate, no new DNS record and no
second edge to watch. It reads the three files the site publishes (`links.json`,
`issues.json`, `hosts.json`) over HTTPS and checks their ETags every ten minutes, so it
is never ahead of the site and never reads `data/` or a bucket. The deploy workflow
publishes it after the site, and a push that leaves the server's code alone leaves the
live revision alone.

Tools, in the family's conventions (one id everywhere, `server_version` and notes[] in
every answer, a cut answer says how to get the rest): `links_search` (the site's
grammar: words, "phrases", -exclusions, site:, year:, wt:, kind:), `links_get` (by id
or URL, with the issues that carried it), `links_list` (a year, host, kind or tag, or
the newest; it replaces the planned `links_host` and `links_year`), `links_issue`,
`links_stats`, `links_on_this_day` and `links_random`. A GET of `/mcp` is a page that
lists them, and `llms.txt` points agents at it. Results carry what the JSON twins carry
and nothing more.

Search is the site's own. The server loads Pagefind's client, packaged beside it from
the build, and reads the published index over HTTPS, and the browser and the server
parse a query with one grammar (`src/lib/search-grammar.ts`): one search, one ranking,
one set of quirks, nothing to keep in step (one step is the server's alone: by relevance
it puts whole-word matches first, so a bare `EDI` finds EDI before Editor; a quoted word
is exact on both sides, 2026-10-24). That replaces the planned in-memory word
index, which would have been a second search with its own ranking and its own answers
to keep in agreement with the site's. A query with no words (a filter alone) is
answered from the records in memory, as the site sends it to a year or issue page
rather than load the whole index. Measured on this Mac against the live site: ready in
about 50 ms from a cold start, the first call (loading the three files) about 240 ms, a
first search 120 to 550 ms while Pagefind fetches its chunks and about 10 ms warm, a
word as common as "the" about a second; every other tool answers in single-digit
milliseconds.

No model at serve time (Jamie's rule: "serving the site should be public and not
having model cost"), no state, no keys; public data needs no auth, and the endpoint's
own limit (100 requests a second and two environments, the smallest it takes) is the
guard. `links_on_this_day` outlived the decision that removed the On this day pages
("I'm not sure on-this-day is meaningful for this data set?"); since the day came back
as a lens on 2026-10-31 (`/on/MM-DD/`), the tool and the page answer the same question.

**And the Librarian.** Once links are a source there (section "The Librarian"), its
MCP answers "what did Jamie say about X" across everything at once. Both can be true:
the Librarian for questions, the links MCP for the record, fast and plain, with no
model in between. Order: the static layer (done), the links MCP (built 2026-10-24,
ahead of a named consumer; the likely first ones are a Claude connector, Otto, and WT
Builder asking "has this been linked before?"), the Librarian ingestion (planned).

## If Pinboard went away

Jamie, 2026-10-23: no plans to leave Pinboard, but "if Pinboard ever went away this
site would give me a possible new solution to stage links for the Weekly Thing". So
the mirror is kept lossless and Pinboard-shaped, not merely sufficient for pages:

- Every field Pinboard returns for a public bookmark is in `data/links/`, including
  `tags` (WT Builder's filing marks) and `meta`. Nothing is summarised away.
- The site publishes that mirror as `/links.json`: every public record with Pinboard's
  fields in Pinboard's order, plus its permalink and its kind, newest first as
  `posts/all` returns them. `npm run validate:site` checks it against `data/links/`
  field by field, so the published copy alone could restore the public bookmarks.
- The 358 private bookmarks live only in the raw export on the Mac. That file is the
  one copy of them outside Pinboard; it belongs in the sysadmin critical-state backup
  bundle (a request for the Systems Administrator, not a change here).
- The sync tool's offline mode already reads a file instead of the API. The day the
  API is gone, the same tool reads the last raw export and the site keeps building.
- WT Builder reads Pinboard through its own integration (`wt-builder/docs/integrations.md`).
  A replacement would be a small, local, Pinboard-shaped reader over `data/` and the
  raw export, so WT Builder's filing marks and notes keep working unchanged. Not
  built, not planned; the point is only that the data shape must never drift from
  Pinboard's.

## Build and hosting

- **Astro and TypeScript** on the nnxyz and POAP pattern, static output, one data
  module. Roughly 17,000 record pages, 7,300 host pages, 330 issue pages, topic and
  year pages: about 25,000 pages, minutes to build.
- **Pagefind** after the build, record pages only.
- **Infrastructure** on the POAP pattern: five CloudFormation stacks (certificate,
  storage, site, delivery, and mcp for the MCP server at `/mcp`, retired 2026-12-05), S3 and CloudFront,
  directory-index function, 5xx alarm on the family topic, GitHub Actions deploying
  `main` through OIDC. `npm run infra:plan` change sets with the `cloud-engineer`
  identity, applied on Jamie's go. The DNS records (the `links` CNAME and the ACM
  validation CNAME) were Jamie's Namecheap step at launch; since 2026-10-27 they are
  code in the `thingelstad.xyz` zone stack in `projects-sysadmin`.
- **Repository** `jthingelstad/links.thingelstad.xyz`, public like its siblings.
  `pinboard/`, `archive/` and `.env*` ignored; the Pinboard token lives only in `.env`
  on the Mac, and CI never holds it.
- **Nightly sync** (decided 2026-10-23): `tools/nightly.sh` runs on the Mac at 00:30
  Central (as the launchd job `com.thingelstad.links-nightly` until 2026-11-01, since
  then as the Dagu job `build-linking-things-nightly` in `otto-ops`): the Pinboard sync, the
  issues join, then bounded slices of the host, facts and Wayback enrichment. It
  commits `data/` and `public/media` as "Linking Things nightly" and pushes, and the
  push deploys. The GitHub Actions shape was not taken: the token stays on the Mac,
  and the archive and model steps have to run here anyway. The sync does not dispatch
  `links-published` to the Librarian for now (Jamie, 2026-10-23: everything except
  sending links to the Librarian). Topics and neighbours will run here too, the
  embedding on Bedrock with the `cloud-engineer` identity (section "Nearest
  neighbours"); archive-derived facts wait for the archive export, which has not
  arrived.
- **Checks**: lint, format, types, unit tests on the data module and the URL
  normaliser, `validate:data` (no private links, no unknown fields),
  `validate:site` (every page in the sitemap, every internal link resolves; every
  feed parses and holds the right records with Central dates; the dataset files match
  `data/`; every site URL in a feed, data or llms file is built; the year llms files
  hold every record exactly once, each in its own Central year; `/newest/` lists the
  newest 50; a public Kudos button on every record; each record an h-entry with its
  permalink as `u-url`, each list of records an h-feed of h-entry rows; Tinylytics
  only in a production build), browser tests at three widths with analytics blocked.
- **Analytics and kudos**: Tinylytics, one script in the layout (the shared
  `js/script.js` with `data-site`, custom kudos set in the site's Tinylytics settings;
  `?kudos=custom` on the old embed URL until 2026-11-02), production host only; a public Kudos button on every record
  (`class="tinylytics_kudos"`, the POAP `Kudos.astro` pattern, never `data-private`)
  keyed on `/links/<id>/`, the count written in by the embed. QA never
  sends a hit or a kudos, and the site check fails if a request reaches
  tinylytics.app. Built 2026-10-23 on site 3842: the script is in the build only when
  the deploy workflow sets `PUBLIC_TINYLYTICS_ENABLED=true`, and loads only on
  links.thingelstad.xyz; `validate:site` fails if any other build mentions
  tinylytics.app (`design/tinylytics.md`).
- **Feeds**: RSS 2.0 and JSON Feed 1.1, as weekly.thingelstad.com ships them (`rss.njk`,
  `feed.njk`). The site feed carries the newest 50 links; each host and topic page has
  its own pair. Measured 2026-10-23: 14,128 host feed files for 7,064 hosts, 41 MB,
  about 1.5 s of build, so every host keeps its pair (the fallback was the 428 hosts
  with five or more links).
- **The sites strip**: Linking Things is in `sites.json` and the strip (Jamie,
  2026-10-23: "99% sure"). The layout vendors `tokens.css` and carries the
  shared h-card and `rel=me` from the start, so joining is one registry line.
- **Microformats** (open-web audit, 2026-10-25, G14 and G15). A record is an h-entry:
  `p-name` the title, `u-bookmark-of` the saved link, `u-url` its own permalink (an
  invisible `<data>`; the `u-bookmark-of` stops a parser implying one), `dt-published`,
  `p-host`, `p-voice`, a `p-issue` on each issue chip and `e-content` the note, which
  the share card reads. The pages that list records (`/newest/`, host, kind, year and
  issue pages) are an h-feed on their `<main>`, named by the page title, of one
  h-entry per record row (`p-name` and `u-url` the record, `dt-published` the time
  saved). A page with a sky card (Phase 3) is an h-feed too, with what its card shows
  as invisible `<data>` (`p-kicker`, `p-headline`, `p-link-count`, `u-sky`): an issue
  with no saved link is one with no entries, and so are the front page, `/sky/` and
  `/topics/`, whose cards light nothing. LinkList writes the rows only when
  asked (`entries`), because the record page lists links inside its own h-entry.
  Nothing a reader sees changes. `validate:site` checks both.

## Ideas beyond the brief

Things the corpus makes possible that the brief did not ask for. Each is cheap unless
marked. None is in a phase until Jamie says so.

**The hyperlink, honoured**

- **Two-way links.** "Cites" and "cited by" on every record is the bidirectional link
  Ted Nelson wanted and the web never had. Say so on the About page, and show both
  directions with equal weight.
- **Trails.** Vannevar Bush's memex idea: a named sequence of links with a sentence
  between each, authored by Jamie in `content/trails/<slug>.md` and rendered as a page
  with its own feed. A model can draft candidates from the neighbour graph for Jamie to
  keep or discard.
- **Lookup from the URL.** Because the id is md5 of the URL, `/lookup/` computes it in
  the browser and fetches the twin: "Has Jamie linked this?" as a page, a bookmarklet,
  and a line in WT Builder's item view.
- **A Netscape bookmark file.** `links.html` in the 1994 bookmark format every browser
  still imports: the whole corpus, loadable into anyone's browser.
- **The blogroll as OPML.** Once feed discovery runs, `blogroll.opml` lists the feeds
  behind the hosts Jamie links most: subscribe to the sites behind twenty-one years of
  links. Pairs with a `/blogroll/` page.
- **Webmentions, forward only.** Sending a Webmention to each newly saved page that
  accepts them is the IndieWeb way to say "Jamie linked to you". Never for the
  back catalogue. A product call.

**The web, as seen from here**

- **The shape of the web page.** Hosts rising and falling by year, the http to https
  turn, platform eras (Medium's peak, Substack's rise, Twitter's fade), TLDs, link
  length, notes per link. Twenty-one years of the web through one person's bookmarks.
  Year pages carry the same for their year.
- **Firsts.** The first link to each platform: first YouTube video, first GitHub
  repository, first Medium post, first Substack, first OpenAI page. A one-page history
  of adoption.
- **Domains that changed hands.** RDAP shows a host's domain registered again after
  Jamie's last link to it: the TUAW story, told per host.

**The editing, made visible**

- **The cutting-room floor.** For each Weekly Thing issue, the links saved that week
  that were not published, and the ratio. The issue page already has the published
  ones; this is the other half of the week.
- **Notes that are essays.** The longest notes (the longest is 23,492 characters) are
  posts in all but name. A page of the hundred longest, newest first.
- **Surprise me.** A random record, one more way in on the home page. (On this day
  was built and then removed on 2026-10-23: Jamie was "not sure on-this-day is
  meaningful for this data set". It came back on 2026-10-31 as a lens, `/on/MM-DD/`, in
  Jamie's approval of direction A: "lens pages at their own URLs with on-this-day and
  topic lenses".)

**People**

- **Authors.** Page metadata names authors; the personal hosts in the top 50 are
  people. A curated `content/people.yaml` (name, hosts, feed, a sentence) makes a
  People browse without trusting noisy metadata. Costly only in Jamie's time.

## Phases

**0. Spike** (one session, no infrastructure). Sync, mirror, join, the Astro skeleton
(home, search, record, host, issue, year), Pagefind, local build. Measures the index
size, the build time and the page weight; produces screenshots. Ends with `AGENTS.md`
for the repo.

**1. Launch.** Infrastructure, DNS, CI deploy, feeds, JSON and Markdown twins,
`llms.txt` and a file per year, About in Jamie's words, Tinylytics, nightly sync, a Things I've built
entry. Connections from existing data only.

**2. Depth.** Host DNS and open-web signals, RDAP for the
428 hosts with five or more links, Wayback, page facts and the "cites" graph from the
archive, kinds, and the first adapters (YouTube, GitHub, Wikipedia, Amazon books).

**3. Browse.** The vectors, neighbours and "similar" on every record, topics (clusters
named by a model) and their pages, and the sky, the walk through the graph (sections
"Inside the graph" and "The sky"). Nothing in it waits on the archive since
2026-10-30. The vectors, neighbours, topics and fixed places came first, in
`data/derived/sky*` (2026-10-30), then `/sky/`.

**4. The Librarian.** The SQLite download, `links.json` in its final shape, and the
Librarian ingesting it (section "The Librarian"), and a links MCP of its own (built
ahead of the rest on 2026-10-24, section "Agents and the MCP"). The site itself stays
static; `/mcp` was a separate server on one path of its distribution until the
MCP was retired on 2026-12-05 for the thingelstad.com MCP.

## Decisions

Jamie, 2026-10-23, with the design's response:

| Question | Answer | Response |
| --- | --- | --- |
| Pinboard's 12-hex id as the permalink | Fine, if we can generate it ourselves | The API `hash` is md5 of the saved URL for all 16,882, so the id is ours to make. Pinboard's web `b:` ids are a different, private id (tested against Jamie's paste). Section "The id". |
| Results open the record | Agree | Done. |
| Which model classifies topics | Defer until the archive is in hand | Phase 3; the design does not depend on it. Superseded 2026-10-30: topics are clusters of the link vectors, named by a model batch, and nothing waits on the archive (section "Topics"). |
| Archived pages: facts plus an excerpt | Not even that; data only; "I don't want us to be a Wayback Machine" | Facts and the cites graph only; no excerpts anywhere. Section "The archive". |
| `_exclude` links and links with no text | Include them, but no landing page for a bare link; later, "I'm good with you exploring what works best" | The card that scales with what is known, explored in the spike with screenshots of both the rich and the bare case. Section "Links that are nothing but a link". |
| Deleted bookmarks | Tombstone, "that could be fun" | Decided; not built yet. A deleted link's page is removed until it is. |
| RDAP | "I don't know what that is", then "RDAP yes, for sure" | In, phase 2, for the 428 hosts with five or more links first, the rest after. |
| Joins the sites strip | 99% yes | Done: one registry line in `shared/sites.json`. |
| Where the weekly sync runs | Defer; consider the Librarian's timing | Decided 2026-10-23: nightly on the Mac at 00:30 Central (`tools/nightly.sh`, from launchd then, from Dagu since 2026-11-01); the `links-published` dispatch settles the ordering with the Librarian either way. |
| A private Like, or a public count | "The kudos button (let's use that name instead of like) is of course public. That is how that feature of tinylytics works." | Named Kudos everywhere. The count shows: the embed's `?kudos=custom` writes it into a button the site draws, and `validate:site` fails a private one. `design/tinylytics.md`. |
| `llms-full.txt` at 36 MB | "Trim. Probably by year or even year month?" | By year: `/years/<yyyy>/llms.txt`, slim rows, 22 files and 10.6 MB together, the largest 0.8 MB, so no month split; `llms.txt` lists them with counts and sizes. A year past 4 MB fails validation and would split by month. |
| On this day | "I'm not sure on-this-day is meaningful for this data set?"; then, 2026-10-31, "lens pages at their own URLs with on-this-day and topic lenses" | Removed 2026-10-23: the 366 day pages, the grid, their checks and their helpers. Back 2026-10-31 as a lens on the sky, `/on/MM-DD/` (section "The sky", Phase 2), with no grid. |
| Checking that links still work | "You don't need to validate the links. They just are." | No page promises a check. The "Link rot, measured" and "Then and now" ideas are dropped; the liveness and "now at" parts of sections "Enrichment" and "Connections" and of phase 2 were brought in line the same day. |
| "Find it on Pinboard" on the record | "get rid of 'find it on pinboard' nobody needs to know pinboard exists." | Gone from every page, twin, feed and llms file; Elsewhere is the Wayback copy and the twins. The "Save to your Pinboard" idea is dropped. Maintainer docs still name Pinboard, as the source. |
| The front page | "very much like Google's front page, where it's just a search box. I think there should be topics, so if you don't know what you want to search, you could do topics. Should show how many pages are in the index. I probably at some point will add like a quote from me on how amazing the hyperlink is. Maybe we have a collection of some quotes like that." | Built: the wordmark, the box and the count above the fold at 500 and 1200 px; a row of ways in, with Topics to go first once topic pages exist; quotes in `content/quotes.md`, one a day, nothing shown while it is empty. The newest links moved to `/newest/`. Surprise me under the count (Jamie, 2026-10-24: "a 'Surprise Me' button on the front page to go to a (sort of?) random link") goes to `/surprise/`. Since 2026-10-31 the sky is the front page ("I love A, the sky is the site"; section "The sky", "The front page") and this page is its plain door, without the script. |

Earlier, same day: the Librarian ingests the site; Tinylytics with kudos per link;
RSS and JSON Feed; model cost at build only, never at serving. The name is Linking
Things.

Later the same day: RDAP yes; a statistics page (section "Statistics"); the bare-link
treatment is left to the build to explore; build started with Opus 5.5 agents on
2026-10-23, the repository initialised locally on `main`.

Then the links MCP: "Let's build it", with search on the site's existing Pagefind
index. Built 2026-10-24 (section "Agents and the MCP").

Then, 2026-10-30: the archive download never finishes, so the gate on topics and
neighbours is lifted, and a neighbours and map spike ran on every public link the same
day (sections "Nearest neighbours", "Inside the graph" and "Topics"). Jamie:
"Approved: write the neighbours and map design into Linking Things DIRECTION.md and
lift the Pinboard archive gate".

Then, the same evening: a design spike of three concepts (Atlas, Doors, Sky), Jamie's
pick of Sky, years as depth and a play mode, and "Approved: build Sky into
links.thingelstad.xyz, with a fixed star layout and Doors as the phone and no-WebGL
view" (section "The sky").

Still open: which of the ideas beyond the brief earn a phase. The GitHub repository and
the Tinylytics site exist.

## Spike results (2026-10-23)

Phase 0 was built the same day by an Opus 5.5 agent and measured on this Mac:

| What | Measured |
| --- | --- |
| Build | 31 to 44 s (Astro 16 to 22 s, Pagefind 14 to 21 s) |
| Pages | 23,970 HTML (16,524 records, 7,064 hosts, 354 issues, 22 years) plus 33,048 JSON and Markdown twins; 284 MB |
| Record page | 8.1 KB mean, about 2.9 KB gzipped; one 14 KB stylesheet; 5 KB of script, on the search page only |
| Pagefind index | 12.5 MB in 16,687 files; 143 index chunks |
| One search | 340 to 400 KB, of which 308 KB is fixed start-up (`pf_meta` 148 KB, wasm 73 KB, script and worker 87 KB) |

Two Pagefind behaviours needed handling at this scale. A query with no words (a
filter alone, such as `wt:3`) loaded the whole 4 MB index; such queries now go to
the year or issue page instead and Pagefind loads only on the first worded search.
And an unmatched word falls back to a shorter prefix (a nonsense word found the ZX
Spectrum post); results are now kept only when the first three letters of each typed
word begin a word in the title, host or text. `pf_meta` grows with the record count
and is the number to watch.

**Bare links, decided:** every link keeps its record page. The bare card (title, host,
date, URL, then only the rows with content) was rendered beside the alternative of
sending bare rows straight to the destination on host pages; the alternative made one
list hold two kinds of row and lost the twin, the Librarian unit and the connections.
The bare example still had twelve links saved the same week. Enrichment rows go to
bare records first.

**Voice label:** the excerpt era was 2007 to 2016 after sampling, wider than the 2007
to 2011 first estimated, and the label leaned on the year until the notes of those
years were cleaned at the source (2026-10-24: the page's words quoted, tool text
dropped, Jamie's words kept bare). Since then the label is read from the note's form
alone and the year plays no part. The fourth label, `agent`, is provenance rather
than a reading: the reading-queue agent tags every bookmark whose note it writes
`_agent` (2026-10-24), and the label follows the tag.

## Risks and unknowns

- **Pagefind at 17,000 records.** Measured in the spike: it holds, with the two
  behaviours above handled in the browser; `pf_meta` is the fixed cost that grows.
- **The archive may never land.** The download never finishes (2026-10-30). The cites
  graph and the `b:` ids wait on it; topics and neighbours do not. If it comes, its
  format is unknown and the adapter contains it.
- **Destinations change.** Links are not checked ("They just are", Jamie,
  2026-10-23), so no page says whether a destination works; every record carries its
  Wayback link.
- **Voice.** The label follows the note's form (a blockquote is the page's words,
  bare text Jamie's). The one reading left is a single paragraph opening with a quote
  mark, taken as a quotation; it will be wrong sometimes.
- **Pinboard's API** allows `posts/all` once per five minutes and returns 11 MB; the
  sync calls `posts/update` first and pulls only when the stamp moved.
- **Copyright** of cached pages: facts only, by design.
- **Pinboard's web ids are private.** No "others saved this" unless the archive
  export carries the ids. Records do not link to Pinboard in any case.
