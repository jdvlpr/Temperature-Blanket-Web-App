-- My Stash: the catalog colorways a person owns (src/lib/server/sync/store.ts,
-- src/lib/stash). One row per colorway. Colorways have no id in the catalog, so a
-- row keeps its brand, yarn, hex and name as saved, and a device matches them
-- to the catalog by name or hex on every read (src/lib/stash/resolve.ts); rows
-- are never rewritten when the catalog renames or re-samples a colorway, so
-- devices with different catalog versions can't fight over one. Revisions share the
-- "userSync" counter, so the changes feed carries stash rows with projects,
-- palettes and preferences. Times are milliseconds since the epoch.
create table "stashColorway" (
  "userId" text not null references "user" ("id") on delete cascade,
  -- Made by the device (a UUID), so a removal and its undo share one row
  "entryId" text not null,
  "brandId" text not null,
  "yarnId" text not null,
  -- Lowercase #rrggbb, as saved
  "hex" text not null,
  -- As saved
  "name" text not null,
  "rev" integer not null,
  -- A removed colorway keeps its row (deletedAt set) so other devices learn of
  -- it. Purged with the other deletion records after 180 days.
  "deletedAt" integer,
  "addedAt" integer not null,
  -- When a device last changed it; the newest change wins
  "updatedAt" integer not null,
  primary key ("userId", "entryId")
);

create index "stashColorway_userId_rev_idx" on "stashColorway" ("userId", "rev");

-- The 2,000-colorway limit counts a person's live rows on every upload; this
-- keeps that count to their live rows instead of every row they ever had
create index "stashColorway_userId_live_idx" on "stashColorway" ("userId") where "deletedAt" is null;
