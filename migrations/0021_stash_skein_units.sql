-- My Stash skein size units: the units a person typed a colorway's skein size
-- in, so it shows back the same way (src/lib/server/sync/store.ts,
-- src/lib/stash/amounts.ts). The size itself stays in skeinGrams and
-- skeinYards (migration 0020); these only remember how to show it. Weight is
-- 'g' or 'oz', length is 'm' or 'yd'. Nullable: null means not chosen (the
-- units preference decides). Older clients that don't send them leave them as
-- they are (the sync routes tell "absent" from an explicit null).
alter table "stashColorway" add column "skeinWeightUnit" text;
alter table "stashColorway" add column "skeinLengthUnit" text;
