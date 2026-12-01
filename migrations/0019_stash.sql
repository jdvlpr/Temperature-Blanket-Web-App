-- My Stash: the catalog colorways a person owns (src/lib/server/sync/store.ts,
-- src/lib/stash). One row per colorway. Colorways have no id in the catalog, so a
-- row keeps its brand, yarn, hex and name as last resolved, and a device matches
-- them to the catalog by name or hex (src/lib/stash/resolve.ts); when the catalog
-- renames or re-samples one, a device rewrites the row. Revisions share the
-- "userSync" counter, so the changes feed carries stash rows with projects,
-- palettes and preferences. Times are milliseconds since the epoch.
create table "stashColorway" (
  "userId" text not null references "user" ("id") on delete cascade,
  -- Made by the device (a UUID), so a rename or re-sample updates the row in place
  "entryId" text not null,
  "brandId" text not null,
  "yarnId" text not null,
  -- Lowercase #rrggbb, as last resolved
  "hex" text not null,
  -- As last resolved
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
