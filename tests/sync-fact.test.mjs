// /sync-fact.json (src/lib/sync-fact.ts): the receipt identities and the
// collection facts Sync reads in place of the MCP's links_stats.
// Run: npm test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as data from '../src/lib/data.ts';
import { syncFact } from '../src/lib/sync-fact.ts';

const generated = '2026-12-05T06:40:00.000Z';

test('the fact names the newest numbered issue, the newest save and the count', () => {
  const fact = syncFact({
    importedChange: '2026-12-04T05:05:09Z',
    issues: [
      { number: 354, date: '2026-11-07T12:00:00Z' },
      { number: null, date: '2026-12-01T12:00:00Z' },
      { number: 355, date: '2026-11-14T12:00:00Z' },
    ],
    links: [
      { saved: '2005-01-01T00:00:00Z' },
      { saved: '2026-12-01T03:00:00Z' },
    ],
    generated,
    stars: [],
    captures: ['c1'],
  });
  assert.deepEqual(fact, {
    version: 1,
    link: { id: '2026-12-04T05:05:09Z', at: '2026-12-04T05:05:09Z' },
    issue: { id: '355', at: '2026-11-14T12:00:00Z' },
    links: {
      count: 2,
      last_saved: '2026-12-01T03:00:00Z',
      generated,
    },
    stars: [],
    bookmark_captures: ['c1'],
  });
});

test('an empty collection says so rather than failing', () => {
  const fact = syncFact({
    importedChange: null,
    issues: [],
    links: [],
    generated,
    stars: [],
    captures: [],
  });
  assert.equal(fact.link, null);
  assert.equal(fact.issue, null);
  assert.deepEqual(fact.links, { count: 0, last_saved: null, generated });
});

test('on the corpus, the facts are the ones links_stats gave', () => {
  const fact = syncFact({
    importedChange: data.importedChange,
    issues: data.issues,
    links: data.links,
    generated,
    stars: data.bookmarkStars,
    captures: data.bookmarkCaptureIds,
  });
  assert.equal(fact.links.count, data.counts.links);
  assert.equal(fact.links.last_saved, data.counts.last);
  const numbered = data.issues.filter((i) => i.number !== null);
  assert.equal(
    fact.issue?.id,
    String(Math.max(...numbered.map((i) => i.number))),
  );
});
