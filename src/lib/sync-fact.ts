// /sync-fact.json: what the public site holds, read back after a deploy.
// `link` and `issue` name the newest imported change and joined issue;
// `links` says what the public collection holds (its count, its newest save
// and when /links.json was generated); `stars` and `bookmark_captures` are the
// public Feedbin star and capture identities, which tools/publish.mjs and
// tools/feedbin-stars.mjs read to know a capture is live. Sync (retired
// 2026-12-05) named the file and read it; the name stays because those two
// read it. No Node imports, so the tests can call it on small inputs.

export interface SyncFactInput {
  importedChange: string | null;
  issues: readonly { number: number | null; date: string }[];
  links: readonly { saved: string }[]; // oldest first
  generated: string;
  stars: unknown[];
  captures: string[];
}

export function syncFact(input: SyncFactInput) {
  const latest = input.issues
    .filter((issue) => Number.isSafeInteger(issue.number))
    .toSorted((a, b) => (b.number ?? 0) - (a.number ?? 0))[0];
  const last = input.links.at(-1);
  return {
    version: 1,
    link: input.importedChange
      ? { id: input.importedChange, at: input.importedChange }
      : null,
    issue: latest ? { id: String(latest.number), at: latest.date } : null,
    links: {
      count: input.links.length,
      last_saved: last?.saved ?? null,
      generated: input.generated,
    },
    stars: input.stars,
    bookmark_captures: input.captures,
  };
}
