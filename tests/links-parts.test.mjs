// The collection in parts (src/lib/dataset.ts): one part a Central year and
// the index that lists them. The parts read in the index's order are
// every link newest first, record for record. /links.json is the index.
// Run: npm test.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import * as data from '../src/lib/data.ts';
import {
  linkRow,
  linksIndex,
  linksIndexDocument,
  linksParts,
} from '../src/lib/dataset.ts';

const generated = '2026-12-05T20:00:00.000Z';
const full = { count: data.newest.length, links: data.newest.map(linkRow) };
const index = linksIndex(generated);

test('the parts in the index order are every link, newest first', () => {
  const joined = linksParts().flatMap((part) => JSON.parse(part.text).links);
  assert.equal(joined.length, full.links.length);
  assert.deepEqual(joined, full.links);
});

test('one part a year, newest year first, each holding only its year', () => {
  const years = linksParts().map((part) => part.year);
  assert.deepEqual(
    years,
    [...years].sort((a, b) => b - a),
  );
  assert.equal(new Set(years).size, years.length);
  for (const part of linksParts()) {
    const doc = JSON.parse(part.text);
    assert.deepEqual(Object.keys(doc), [
      'version',
      'site',
      'year',
      'count',
      'links',
    ]);
    assert.equal(doc.year, part.year);
    assert.equal(doc.count, doc.links.length);
    assert.ok(part.links.every((link) => link.year === part.year));
  }
});

test('the index gives each part its address, size, saves and hash', () => {
  assert.equal(index.version, 2);
  assert.equal(index.generated, generated);
  assert.equal(index.count, full.count);
  assert.equal(index.last_saved, full.links[0].saved);
  assert.equal(index.first_saved, full.links.at(-1).saved);
  for (const [i, part] of linksParts().entries()) {
    const entry = index.parts[i];
    assert.equal(entry.year, part.year);
    assert.equal(
      entry.url,
      `https://links.thingelstad.xyz/years/${part.year}/links.json`,
    );
    assert.equal(entry.count, part.links.length);
    assert.equal(entry.bytes, Buffer.byteLength(part.text));
    assert.equal(
      entry.sha256,
      createHash('sha256').update(part.text).digest('hex'),
    );
    assert.equal(entry.last_saved, part.links[0].saved);
    assert.equal(entry.first_saved, part.links.at(-1).saved);
  }
});

test('a part carries no build time, so its hash moves only with its links', () => {
  for (const part of linksParts()) assert.ok(!part.text.includes(generated));
  assert.notEqual(
    linksIndexDocument(generated),
    linksIndexDocument('2026-12-06T00:00:00.000Z'),
  );
});

test('every part is well under what CloudFront compresses', () => {
  for (const part of linksParts()) assert.ok(part.bytes < 4_000_000, part.year);
});
