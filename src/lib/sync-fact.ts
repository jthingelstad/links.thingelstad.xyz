// /sync-fact.json (docs/SYNC-RECEIPTS.md): what Sync reads to say whether
// the site has the newest link and issue. `link` and `issue` are the receipt
// identities tools/sync-receipt.mjs compares; `links` says what the public
// collection holds (its count, its newest save and when /links.json was
// generated), the facts Sync read from the MCP's links_stats until
// 2026-12-05. No Node imports, so the tests can call it on small inputs.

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
