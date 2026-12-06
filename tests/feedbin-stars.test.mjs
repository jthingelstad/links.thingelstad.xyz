// The runner the otto-ops Dagu job copy-feedbin-stars-to-pinboard calls.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { parseEnv, run, shouldFail } from '../tools/feedbin-stars.mjs';

const feedUrl = 'https://feedbin.com/starred/synthetic.xml';
const env = {
  FEEDBIN_STARRED_FEED_URL: feedUrl,
  PINBOARD_API_TOKEN: 'synthetic-token',
};
const xml = await fs.readFile(
  new URL('./fixtures/feedbin/starred.xml', import.meta.url),
  'utf8',
);
const feed = async (url) => {
  if (url === feedUrl) return { ok: true, text: async () => xml };
  return { ok: true, json: async () => ({ bookmark_captures: [] }) };
};
const down = async (url) => {
  if (url === feedUrl)
    return { ok: false, status: 503, text: async () => feedUrl };
  return { ok: false };
};
const journalFile = async () =>
  path.join(
    await fs.mkdtemp(path.join(os.tmpdir(), 'stars-')),
    'feedbin-stars.json',
  );
const post = (url) => ({
  href: url,
  description: 'Title',
  extended: '',
  meta: 'a'.repeat(32),
  hash: createHash('md5').update(url).digest('hex'),
  time: '2026-12-05T12:00:00Z',
  shared: 'yes',
  toread: 'no',
  tags: '',
});
const pinboard = (saved = new Set()) => ({
  get: async (url) =>
    saved.has(url)
      ? { url, saved_at: '2026-12-05T12:00:00Z', shared: 'yes' }
      : null,
  add: async (item) => {
    saved.add(item.url);
    return true;
  },
  capture: async (url) => (saved.has(url) ? post(url) : null),
});
const aws = () => {
  const calls = { stored: [], events: [] };
  return {
    calls,
    s3: {
      put: async (bucket, key) => {
        calls.stored.push([bucket, key]);
      },
    },
    eventBridge: {
      put: async (event) => {
        calls.events.push(event);
        return { FailedEntryCount: 0, Entries: [{ EventId: 'ok' }] };
      },
    },
  };
};
const quiet = () => {};

test('env lines are read without quotes and never override what is set', () => {
  assert.deepEqual(parseEnv('# note\nA=1\nB="two words"\nlower=x\n'), {
    A: '1',
    B: 'two words',
  });
});

test('a long outage fails the job at three hours and once a day after, not every run', () => {
  assert.deepEqual([1, 5, 6, 7, 53, 54, 102].map(shouldFail), [
    false,
    false,
    true,
    false,
    false,
    true,
    true,
  ]);
});

test('missing settings and a missing journal stop before any request', async () => {
  let requests = 0;
  const request = async () => {
    requests++;
  };
  await assert.rejects(
    run({ argv: [], env: {}, file: await journalFile(), request }),
    /Feedbin is not configured/,
  );
  await assert.rejects(
    run({
      argv: [],
      env: { FEEDBIN_STARRED_FEED_URL: feedUrl },
      file: await journalFile(),
      request,
    }),
    /Pinboard is not configured/,
  );
  await assert.rejects(
    run({ argv: [], env, file: await journalFile(), request }),
    /--first-run/,
  );
  assert.equal(requests, 0);
});

test('a run saves missing stars, captures them for Linking Things, and prints counts only', async () => {
  const file = await journalFile();
  const lines = [];
  const services = aws();
  const { report, fail } = await run({
    argv: ['--first-run'],
    env,
    file,
    request: feed,
    aws: services,
    pinboard: pinboard(),
    log: (line) => lines.push(line),
  });
  assert.equal(fail, false);
  assert.equal(report.added, 2);
  assert.equal(report.bookmarks.captured, 2);
  assert.equal(services.calls.stored.length, 2);
  assert.ok(
    services.calls.stored.every(
      ([bucket, key]) =>
        bucket === 'links-storage-inbox-999153317627' &&
        key.startsWith('bookmarks/'),
    ),
  );
  assert.deepEqual(
    services.calls.events.map((e) => [e.source, e['detail-type']]),
    [['pinboard', 'bookmarks-ready']],
  );
  assert.doesNotMatch(
    lines.join('\n'),
    /example\.com|feedbin\.com|synthetic-token/,
  );
  const journal = JSON.parse(await fs.readFile(file, 'utf8'));
  assert.equal(journal.run_failures, 0);
  assert.ok(
    Object.values(journal.items).every(
      (item) => item.state === 'present' && item.handoff,
    ),
  );
  assert.equal((await fs.stat(file)).mode & 0o777, 0o600);
});

test('a Feedbin outage keeps the journal, counts the run and fails only at the sixth', async () => {
  const file = await journalFile();
  await fs.writeFile(
    file,
    JSON.stringify({
      version: 1,
      initialized_at: '2026-10-27T00:00:00Z',
      latest: null,
      items: {},
      run_failures: 4,
    }),
  );
  const first = await run({
    env,
    file,
    request: down,
    aws: aws(),
    pinboard: pinboard(),
    log: quiet,
  });
  assert.equal(first.fail, false);
  assert.doesNotMatch(first.report.error, /synthetic/);
  const second = await run({
    env,
    file,
    request: down,
    aws: aws(),
    pinboard: pinboard(),
    log: quiet,
  });
  assert.equal(second.fail, true);
  const recovered = await run({
    env,
    file,
    request: feed,
    aws: aws(),
    pinboard: pinboard(),
    log: quiet,
  });
  assert.equal(recovered.report.run_failures, 0);
});

test('a refused wake-up keeps the capture receipts already checkpointed', async () => {
  const file = await journalFile();
  const services = aws();
  services.eventBridge.put = async () => ({
    FailedEntryCount: 1,
    Entries: [{ ErrorCode: 'InternalFailure' }],
  });
  const { report, fail } = await run({
    argv: ['--first-run'],
    env,
    file,
    request: feed,
    aws: services,
    pinboard: pinboard(),
    log: quiet,
  });
  assert.equal(fail, false);
  assert.match(report.error, /wake-up/);
  assert.equal(services.calls.stored.length, 2);
  const journal = JSON.parse(await fs.readFile(file, 'utf8'));
  assert.equal(journal.run_failures, 1);
  const items = Object.values(journal.items);
  assert.equal(items.length, 2);
  assert.ok(items.every((item) => item.handoff?.key.startsWith('bookmarks/')));
  // The retry re-sends only the wake-up: no second capture of either star.
  const retry = aws();
  const again = await run({
    env,
    file,
    request: feed,
    aws: retry,
    pinboard: pinboard(new Set(items.map((item) => item.url))),
    log: quiet,
  });
  assert.equal(again.report.run_failures, 0);
  assert.equal(retry.calls.stored.length, 0);
  assert.equal(retry.calls.events.length, 1);
});

test('a preview looks up queued stars and writes nothing anywhere', async () => {
  const file = await journalFile();
  const state = JSON.stringify({
    version: 1,
    initialized_at: '2026-10-27T00:00:00Z',
    latest: null,
    items: {},
  });
  await fs.writeFile(file, state);
  const services = aws();
  const { report } = await run({
    argv: ['--preview'],
    env,
    file,
    request: feed,
    aws: services,
    pinboard: {
      ...pinboard(),
      add: async () => {
        throw new Error('must not write');
      },
    },
    log: quiet,
  });
  assert.equal(report.mode, 'preview');
  assert.equal(report.missing, 2);
  assert.equal(await fs.readFile(file, 'utf8'), state);
  assert.deepEqual(services.calls, { stored: [], events: [] });
});
