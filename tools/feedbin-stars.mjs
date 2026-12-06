// Feedbin stars -> Pinboard -> Linking Things (hops 22 and 23). The otto-ops
// Dagu job copy-feedbin-stars-to-pinboard runs this every half hour as the
// cloud-engineer identity; it ran in the sync Lambda until 2026-12-05 (Jamie:
// "I love the idea of getting the pinboard to Feedbin into Dagu").
//
//   node tools/feedbin-stars.mjs            import, capture, wake the publisher
//   node tools/feedbin-stars.mjs --preview  look up queued stars; write nothing
//
// The journal lives outside git. A missing journal stops the run unless
// --first-run is given, so a lost file cannot quietly re-save bookmarks Jamie
// deleted on purpose. Output is counts only: no article URL, feed address or
// provider response is printed.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { feedbinConfig, importStars, readFeedbin } from './feedbin.mjs';
import { pinboardClient } from './pinboard.mjs';
import { handoffBookmarks } from './star-capture.mjs';

export const JOURNAL = path.join(
  os.homedir(),
  'Library/Application Support/links.thingelstad.xyz/feedbin-stars.json',
);
export const INBOX_BUCKET = 'links-storage-inbox-999153317627';
export const BUS = 'thingelstad-publishing';
const FACT_URL = 'https://links.thingelstad.xyz/sync-fact.json';
const stamp = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

/** Read KEY=VALUE lines without overriding the environment. */
export function parseEnv(text) {
  const values = {};
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return values;
}

/** Consecutive failed runs fail the Dagu job only at the sixth (three hours)
 * and once a day after, so a long Feedbin outage posts once, not every run. */
export const shouldFail = (failures) =>
  failures >= 6 && (failures - 6) % 48 === 0;

export async function readJournal(file = JOURNAL) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw new Error('The Feedbin journal is unreadable.', { cause: error });
  }
}

export async function writeJournal(state, file = JOURNAL) {
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temporary, JSON.stringify(state, null, 1), {
    mode: 0o600,
  });
  await fs.rename(temporary, file);
}

async function processedCaptures(request = fetch) {
  try {
    const response = await request(FACT_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok ? ((await response.json()).bookmark_captures ?? []) : [];
  } catch {
    return [];
  }
}

export async function run({
  argv = process.argv.slice(2),
  env = process.env,
  file = JOURNAL,
  request = fetch,
  aws = null,
  pinboard: client = null,
  log = console.log,
} = {}) {
  const preview = argv.includes('--preview');
  const config = feedbinConfig(
    env.FEEDBIN_STARRED_FEED_URL,
    preview ? 'preview' : 'active',
  );
  if (!env.PINBOARD_API_TOKEN) throw new Error('Pinboard is not configured.');
  const state = await readJournal(file);
  if (!state && !argv.includes('--first-run'))
    throw new Error(
      'No Feedbin journal; pass --first-run only for a deliberate first import.',
    );
  const pinboard =
    client ?? pinboardClient({ token: env.PINBOARD_API_TOKEN, fetch: request });
  const checkpoint = (next) => writeJournal(next, file);
  const report = { mode: config.mode };
  let next = state;
  try {
    const entries = await readFeedbin(config, request);
    const result = await importStars({
      state,
      entries,
      now: stamp(),
      config,
      pinboard,
      checkpoint,
    });
    next = result.state;
    Object.assign(report, result.report, { articles_in_feed: entries.length });
    if (!preview) {
      const { s3, eventBridge } = aws ?? (await awsClients());
      const handoff = await handoffBookmarks({
        state: next,
        now: stamp(),
        pinboard,
        processed: await processedCaptures(request),
        store: (key, body) => s3.put(INBOX_BUCKET, key, body),
        checkpoint,
        emit: (event) => eventBridge.put(event),
      });
      next = handoff.state;
      report.bookmarks = handoff.report;
    }
  } catch (error) {
    report.error = error?.message ?? 'The import failed.';
    // A throw mid-import or mid-handoff leaves `next` behind the checkpoints
    // already written (a capture receipt, say). The journal on disk is the
    // latest good state; keep it, so a retry only re-sends the wake-up.
    if (!preview) next = (await readJournal(file)) ?? next;
  }
  if (preview) {
    log(JSON.stringify(report));
    return { report, fail: Boolean(report.error) };
  }
  const failed = Boolean(report.error);
  next = { ...(next ?? (await readJournal(file))) };
  next.run_failures = failed ? (next.run_failures ?? 0) + 1 : 0;
  if (next.version === 1) await writeJournal(next, file);
  report.run_failures = next.run_failures;
  log(JSON.stringify(report));
  return { report, fail: failed && shouldFail(next.run_failures) };
}

async function awsClients() {
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
  const { EventBridgeClient, PutEventsCommand } =
    await import('@aws-sdk/client-eventbridge');
  const s3 = new S3Client({ region: 'us-east-1' });
  const events = new EventBridgeClient({ region: 'us-east-1' });
  return {
    s3: {
      put: (Bucket, Key, Body) =>
        s3.send(
          new PutObjectCommand({
            Bucket,
            Key,
            Body,
            ContentType: 'application/json',
            ServerSideEncryption: 'AES256',
          }),
        ),
    },
    eventBridge: {
      put: (event) =>
        events.send(
          new PutEventsCommand({
            Entries: [
              {
                EventBusName: BUS,
                Source: event.source,
                DetailType: event['detail-type'],
                Detail: JSON.stringify(event.detail),
              },
            ],
          }),
        ),
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  let env = process.env;
  try {
    env = {
      ...parseEnv(await fs.readFile(path.join(root, '.env'), 'utf8')),
      ...process.env,
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  try {
    const { fail } = await run({ env });
    process.exitCode = fail ? 1 : 0;
  } catch (error) {
    console.error(error?.message ?? 'The import could not start.');
    process.exitCode = 1;
  }
}
