// Titles as pages and feeds show them (src/lib/titles.ts), and the made-up
// clocks shown as a date alone (src/lib/data.ts). Run: npm test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as data from '../src/lib/data.ts';
import { shownTitle, titleEndings } from '../src/lib/titles.ts';

const endings = titleEndings([
  {
    host: 'lethain.com',
    title: 'Staff engineer archetypes | Irrational Exuberance',
  },
  {
    host: 'lethain.com',
    title: 'Writing an engineering strategy | Irrational Exuberance',
  },
  { host: 'example.com', title: 'Part one - Notes' },
]);
const shown = (title, host) => shownTitle(title, host, endings);

test("a site's name on the end of a title is dropped", () => {
  assert.equal(shown("Social RSS | Seth's Blog", 'seths.blog'), 'Social RSS');
  assert.equal(
    shown('Diversity in Open Source Is Even Worse | WIRED', 'wired.com'),
    'Diversity in Open Source Is Even Worse',
  );
  assert.equal(
    shown('The Mac needs Shortcuts – Six Colors', 'sixcolors.com'),
    'The Mac needs Shortcuts',
  );
  assert.equal(
    shown('Community Bank Boom - Videos from CNN.com', 'cnn.com'),
    'Community Bank Boom',
  );
  // Shared by two links from the host, though not its name.
  assert.equal(
    shown('Staff engineer archetypes | Irrational Exuberance', 'lethain.com'),
    'Staff engineer archetypes',
  );
});

test('anything else is left as saved', () => {
  for (const [title, host] of [
    ['Part one - Notes', 'example.com'],
    ['Hello - World', 'other.org'],
    ['Apple | Apple', 'apple.com'],
    ['No separator here', 'seths.blog'],
    ['Mid-sentence hyphens-are-not-separators', 'sentence.com'],
    // The site first and the article after (Codex on PR #8).
    ['Panic Blog » Panic State of the Union', 'panic.com'],
    ['Asciiflow - ASCII Flow Diagram Tool', 'asciiflow.com'],
    ['Case Studies — CouchDB: The NoSQL Document Database', 'couch.io'],
  ])
    assert.equal(shown(title, host), title);
  // A home page keeps its title.
  assert.equal(
    shownTitle("Social RSS | Seth's Blog", 'seths.blog', endings, true),
    "Social RSS | Seth's Blog",
  );
});

test('every link keeps its saved title, and a shown one', () => {
  for (const link of data.links) {
    assert.notEqual(link.shown.trim(), '', link.id);
    // A link saved with no title is shown by its address: a record page with
    // no words in its body is left out of the search index, which failed the
    // build on 2026-12-02, the first night one was saved.
    if (link.title.trim() === '')
      assert.equal(link.shown, data.displayUrl(link.url), link.id);
    else assert.ok(link.title.trim().startsWith(link.shown.trim()), link.id);
  }
  const untitled = data.linkById.get('e1ac3ecb59b2');
  if (untitled?.title === '')
    assert.equal(untitled.shown, 'www.berkshirehathaway.com/dec0126.pdf');
});

test('a made-up clock is shown as the date alone', () => {
  const at = (saved) => data.links.find((link) => link.saved === saved);
  // 67 links an import stamped with one second.
  assert.equal(at('2010-12-05T12:21:18Z').clock, false);
  // On the hour exactly.
  assert.equal(at('2008-01-09T20:00:00Z').clock, false);
  // Real to the second, and real to the minute.
  assert.equal(at('2005-08-02T16:49:06Z').clock, true);
  assert.equal(at('2008-01-03T16:11:00Z').clock, true);
  assert.ok(data.links.filter((link) => !link.clock).length < 300);
});
