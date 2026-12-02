-- My Stash amounts: how much of a colorway a person has (src/lib/server/sync/store.ts,
-- src/lib/stash/amounts.ts). All nullable: null means not entered. The amount is
-- stored as typed, with its unit, so nothing is converted on the way in:
-- 'skeins' (decimals allowed) or a weight, 'g' or 'oz'. A skein's own size
-- (grams and yards) is only for amounts in skeins; null means the catalog's
-- default for the yarn. Older clients that don't send these fields leave them
-- as they are (the sync routes tell "absent" from an explicit null).
alter table "stashColorway" add column "amount" real;
alter table "stashColorway" add column "amountUnit" text;
alter table "stashColorway" add column "skeinGrams" real;
alter table "stashColorway" add column "skeinYards" real;
