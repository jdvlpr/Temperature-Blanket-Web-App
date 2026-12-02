// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
//
// This file is part of Temperature-Blanket-Web-App.
//
// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.
//
// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

import { createTestD1 } from '#lib/server/test-d1.js';
import { STASH_LIMIT, type StashInput } from '#lib/sync/protocol.js';
import type { R2Bucket } from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { parseStashInput } from './request';
import {
  cleanUpUserSync,
  DELETION_RECORD_TTL_MS,
  listChanges,
  saveProject,
  savePalette,
  saveStash,
} from './store';

function setup() {
  const { d1, sqlite } = createTestD1();
  const now = new Date().toISOString();
  for (const id of ['u1', 'u2'])
    sqlite.exec(
      `insert into "user" values ('${id}', '', '${id}@example.test', 1, null, '${now}', '${now}')`,
    );
  return { d1, sqlite };
}

const entry = (
  id: string,
  overrides: Partial<StashInput> = {},
): StashInput => ({
  entryId: id,
  brandId: 'malabrigo',
  yarnId: 'worsted',
  hex: '#6a6e23',
  name: `Color ${id}`,
  addedAt: 1000,
  updatedAt: 1000,
  deleted: false,
  ...overrides,
});

describe('saveStash', () => {
  it('saves entries with consecutive revisions, and an older change to one is kept out', async () => {
    const { d1 } = setup();
    const first = await saveStash(d1, 'u1', [entry('a'), entry('b')]);
    expect(first.liveCount).toBe(2);
    expect(first.results).toMatchObject([
      { entryId: 'a', applied: true, entry: { rev: 1, deleted: false } },
      { entryId: 'b', applied: true, entry: { rev: 2 } },
    ]);

    // Renamed by a newer change; an older one from another device doesn't undo it
    const next = await saveStash(d1, 'u1', [
      entry('a', { name: 'Renamed', updatedAt: 2000 }),
    ]);
    expect(next.results[0]).toMatchObject({
      applied: true,
      entry: { rev: 3, name: 'Renamed' },
    });
    const stale = await saveStash(d1, 'u1', [
      entry('a', { name: 'Stale', updatedAt: 1500 }),
    ]);
    expect(stale.results[0]).toMatchObject({
      applied: false,
      entry: { rev: 3, name: 'Renamed', updatedAt: 2000 },
    });
    // An equal time is kept out too
    const tie = await saveStash(d1, 'u1', [
      entry('a', { name: 'Tie', updatedAt: 2000 }),
    ]);
    expect(tie.results[0]).toMatchObject({ applied: false });
  });

  it('keeps a removal as a record, and a newer change brings the entry back', async () => {
    const { d1 } = setup();
    await saveStash(d1, 'u1', [entry('a')]);
    const removed = await saveStash(
      d1,
      'u1',
      [entry('a', { deleted: true, updatedAt: 2000 })],
      5000,
    );
    expect(removed.liveCount).toBe(0);
    expect(removed.results[0]).toMatchObject({
      applied: true,
      entry: { deleted: true, rev: 2 },
    });
    // Removing it again changes nothing for the count
    const again = await saveStash(d1, 'u1', [
      entry('a', { deleted: true, updatedAt: 3000 }),
    ]);
    expect(again.liveCount).toBe(0);
    const undone = await saveStash(d1, 'u1', [entry('a', { updatedAt: 4000 })]);
    expect(undone.liveCount).toBe(1);
    expect(undone.results[0]).toMatchObject({
      entry: { deleted: false, updatedAt: 4000 },
    });
  });

  it('takes the newest of an entry sent twice in one request, and never crashes on two entries for one colorway', async () => {
    const { d1, sqlite } = setup();
    const { results } = await saveStash(d1, 'u1', [
      entry('a', { name: 'Old', updatedAt: 1000 }),
      entry('a', { name: 'New', updatedAt: 2000 }),
      // Two devices added the same colorway: the device collapses them later
      entry('b', { name: 'New', updatedAt: 2000 }),
    ]);
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ entry: { name: 'New' } });
    expect(
      sqlite.prepare(`select count(*) as n from "stashColorway"`).get(),
    ).toEqual({ n: 2 });
  });

  it('refuses entries beyond the live limit on their own, but never a removal or a change to one it has', async () => {
    const { d1, sqlite } = setup();
    const insert = sqlite.prepare(
      `insert into "stashColorway" ("userId", "entryId", "brandId", "yarnId", "hex", "name", "rev", "deletedAt", "addedAt", "updatedAt") values ('u1', ?, 'b', 'y', '#000000', 'n', 1, ?, 1, 1)`,
    );
    for (let i = 0; i < STASH_LIMIT - 1; i++) insert.run(`seed-${i}`, null);
    // Removed ones don't count
    for (let i = 0; i < 50; i++) insert.run(`gone-${i}`, 5);

    const { results, liveCount } = await saveStash(d1, 'u1', [
      entry('new-1'),
      entry('new-2'),
      entry('seed-0', { name: 'Edited', updatedAt: 2000 }),
    ]);
    expect(liveCount).toBe(STASH_LIMIT);
    expect(results[0]).toMatchObject({ applied: true });
    expect(results[1]).toMatchObject({
      entryId: 'new-2',
      error: 'STASH_LIMIT',
      message: 'My Stash holds up to 2,000 colorways',
    });
    expect(results[2]).toMatchObject({ applied: true });

    const removal = await saveStash(d1, 'u1', [
      entry('seed-1', { deleted: true, updatedAt: 2000 }),
      entry('new-3'),
    ]);
    // The removal made room for the new one
    expect(removal.results.map((r) => 'entry' in r)).toEqual([true, true]);
    expect(removal.liveCount).toBe(STASH_LIMIT);
  });

  it('takes a few queries however many entries there are, since a request may run only 50 on the free plan', async () => {
    const { d1 } = setup();
    let queries = 0;
    const counted = new Proxy(d1, {
      get(target, key, receiver) {
        const value = Reflect.get(target, key, receiver);
        if (key !== 'prepare') return value;
        return (sql: string) => {
          queries++;
          return (value as (sql: string) => unknown).call(target, sql);
        };
      },
    });
    const entries = Array.from({ length: 100 }, (_, i) => entry(`e${i}`));
    const { results } = await saveStash(counted, 'u1', entries, 5000);
    expect(results).toHaveLength(100);
    expect(queries).toBeLessThanOrEqual(6);
    // Consecutive revisions in request order
    expect(results.map((r) => ('entry' in r ? r.entry.rev : 0))).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
  });

  it('stamps a removal with the server’s time, not the device’s', async () => {
    const { d1, sqlite } = setup();
    await saveStash(
      d1,
      'u1',
      [entry('a', { deleted: true, updatedAt: 99_999_999_999_999 })],
      5000,
    );
    expect(
      sqlite.prepare(`select "deletedAt" from "stashColorway"`).get(),
    ).toEqual({ deletedAt: 5000 });
  });

  it('keeps accounts apart', async () => {
    const { d1 } = setup();
    await saveStash(d1, 'u1', [entry('a')]);
    const other = await saveStash(d1, 'u2', [entry('a', { name: 'Theirs' })]);
    expect(other.results[0]).toMatchObject({
      applied: true,
      entry: { name: 'Theirs' },
    });
    expect(await listChanges(d1, 'u1', 0, 100)).toMatchObject({
      stash: [{ entryId: 'a', name: 'Color a' }],
    });
  });

  it('keeps amounts a save leaves out, and clears one sent as null', async () => {
    const { d1, sqlite } = setup();
    await saveStash(d1, 'u1', [
      entry('a', {
        amount: 2.5,
        amountUnit: 'skeins',
        skeinGrams: 100,
        skeinYards: 200,
      }),
    ]);
    // An older app saves a rename without the fields: they stay
    const renamed = await saveStash(d1, 'u1', [
      entry('a', { name: 'Renamed', updatedAt: 2000 }),
    ]);
    expect(renamed.results[0]).toMatchObject({
      applied: true,
      entry: {
        name: 'Renamed',
        amount: 2.5,
        amountUnit: 'skeins',
        skeinGrams: 100,
        skeinYards: 200,
      },
    });
    // A removal and its undo without them keep them too
    await saveStash(d1, 'u1', [entry('a', { deleted: true, updatedAt: 3000 })]);
    const back = await saveStash(d1, 'u1', [entry('a', { updatedAt: 4000 })]);
    expect(back.results[0]).toMatchObject({
      entry: { amount: 2.5, amountUnit: 'skeins' },
    });
    // Explicit null clears just that field; a value replaces
    await saveStash(d1, 'u1', [
      entry('a', { updatedAt: 5000, skeinGrams: null, amount: 3 }),
    ]);
    expect(sqlite.prepare(`select * from "stashColorway"`).get()).toMatchObject(
      {
        amount: 3,
        amountUnit: 'skeins',
        skeinGrams: null,
        skeinYards: 200,
      },
    );
    // A stale change doesn't touch them
    await saveStash(d1, 'u1', [
      entry('a', { updatedAt: 4500, amount: null, amountUnit: null }),
    ]);
    expect(
      sqlite.prepare(`select "amount" from "stashColorway"`).get(),
    ).toEqual({ amount: 3 });
  });

  it('keeps the skein units a save leaves out, and clears one sent as null', async () => {
    const { d1, sqlite } = setup();
    await saveStash(d1, 'u1', [
      entry('a', {
        skeinGrams: 100,
        skeinYards: 192,
        skeinWeightUnit: 'g',
        skeinLengthUnit: 'm',
      }),
    ]);
    // An older app's rename leaves them
    const renamed = await saveStash(d1, 'u1', [
      entry('a', { name: 'Renamed', updatedAt: 2000 }),
    ]);
    expect(renamed.results[0]).toMatchObject({
      entry: {
        skeinGrams: 100,
        skeinWeightUnit: 'g',
        skeinLengthUnit: 'm',
      },
    });
    // A new value replaces one, an explicit null clears the other
    await saveStash(d1, 'u1', [
      entry('a', {
        updatedAt: 3000,
        skeinWeightUnit: 'oz',
        skeinLengthUnit: null,
      }),
    ]);
    expect(sqlite.prepare(`select * from "stashColorway"`).get()).toMatchObject(
      { skeinGrams: 100, skeinWeightUnit: 'oz', skeinLengthUnit: null },
    );
    expect(await listChanges(d1, 'u1', 0, 100)).toMatchObject({
      stash: [{ skeinWeightUnit: 'oz', skeinLengthUnit: null }],
    });
  });

  it('a new entry without amounts has them null, and the feed carries them', async () => {
    const { d1 } = setup();
    await saveStash(d1, 'u1', [
      entry('a'),
      entry('b', { amount: 150, amountUnit: 'g' }),
    ]);
    expect(await listChanges(d1, 'u1', 0, 100)).toMatchObject({
      stash: [
        { entryId: 'a', amount: null, amountUnit: null, skeinGrams: null },
        { entryId: 'b', amount: 150, amountUnit: 'g' },
      ],
    });
  });

  it('stash rows go with the user', async () => {
    const { d1, sqlite } = setup();
    await saveStash(d1, 'u1', [entry('a')]);
    sqlite.exec(`delete from "user" where "id" = 'u1'`);
    expect(
      sqlite.prepare(`select count(*) as n from "stashColorway"`).get(),
    ).toEqual({ n: 0 });
  });
});

describe('the changes feed with stash', () => {
  it('carries stash entries beside projects and palettes, in revision order, paging between them', async () => {
    const { d1 } = setup();
    const bucket = { put: async () => ({}), delete: async () => {} };
    await saveProject(d1, bucket as unknown as R2Bucket, {
      userId: 'u1',
      projectId: 'p',
      baseRev: null,
      clientUpdatedAt: 1,
      schemaVersion: 1,
      title: 'T',
      contentHash: 'a'.repeat(64),
      sizeBytes: 1,
      body: new ArrayBuffer(1),
    });
    await saveStash(d1, 'u1', [entry('a'), entry('b'), entry('c')]);
    await savePalette(d1, 'u1', 'x', {
      name: '',
      code: 'palette:ff0000',
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      purged: false,
    });

    const first = await listChanges(d1, 'u1', 0, 3);
    expect(first).toMatchObject({
      changes: [{ id: 'p', rev: 1 }],
      stash: [
        { entryId: 'a', rev: 2 },
        { entryId: 'b', rev: 3 },
      ],
      palettes: [],
      nextSince: 3,
      hasMore: true,
    });
    expect(await listChanges(d1, 'u1', 3, 3)).toMatchObject({
      changes: [],
      stash: [{ entryId: 'c', rev: 4 }],
      palettes: [{ id: 'x', rev: 5 }],
      hasMore: false,
    });
  });

  it('has an empty stash list when there is none, so the key is always there', async () => {
    const { d1 } = setup();
    expect(await listChanges(d1, 'u1', 0, 100)).toMatchObject({ stash: [] });
  });

  it('purges removal records with the others, and a device older than that compares everything', async () => {
    const { d1, sqlite } = setup();
    const bucket = { delete: async () => {} } as unknown as R2Bucket;
    const t0 = Date.parse('2026-01-01T00:00:00Z');
    await saveStash(d1, 'u1', [entry('gone'), entry('kept')], t0);
    await saveStash(
      d1,
      'u1',
      [entry('gone', { deleted: true, updatedAt: 2000 })],
      t0,
    );
    expect(await listChanges(d1, 'u1', 1, 100)).toMatchObject({
      fullResyncRequired: false,
    });

    await cleanUpUserSync(d1, bucket, 'u1', t0 + DELETION_RECORD_TTL_MS + 1);
    expect(
      sqlite.prepare(`select "entryId" from "stashColorway"`).all(),
    ).toEqual([{ entryId: 'kept' }]);
    // The removal was revision 3
    expect(await listChanges(d1, 'u1', 2, 100)).toMatchObject({
      fullResyncRequired: true,
    });
    expect(await listChanges(d1, 'u1', 3, 100)).toMatchObject({
      fullResyncRequired: false,
    });
    // From the start, a full list: the live entry, no removal record
    expect(await listChanges(d1, 'u1', 0, 100)).toMatchObject({
      fullResyncRequired: false,
      stash: [{ entryId: 'kept' }],
    });
  });
});

describe('parseStashInput', () => {
  const ok = (overrides: Record<string, unknown> = {}) =>
    parseStashInput({ ...entry('id-1'), ...overrides });

  it('accepts an entry as the catalog gives it', () => {
    expect(ok()).toEqual({ ok: true, value: entry('id-1') });
  });

  it('refuses what the catalog never gives', () => {
    for (const bad of [
      { entryId: '' },
      { entryId: 'x'.repeat(65) },
      { entryId: 'has space' },
      { brandId: 'Malabrigo' },
      { brandId: 'a-b' },
      { yarnId: '' },
      { yarnId: 'x'.repeat(65) },
      { hex: '#6A6E23' },
      { hex: '6a6e23' },
      { hex: '#6a6e2' },
      { name: '' },
      { name: '   ' },
      { name: 'x'.repeat(101) },
      { name: 'a\nb' },
      { name: 5 },
      { addedAt: -1 },
      { updatedAt: 1.5 },
      { updatedAt: '1' },
      { deleted: 'false' },
      { deleted: undefined },
    ])
      expect(ok(bad), JSON.stringify(bad)).toMatchObject({
        ok: false,
        status: 400,
        code: 'INVALID_REQUEST',
      });
    expect(parseStashInput(null)).toMatchObject({ ok: false });
    expect(parseStashInput('a')).toMatchObject({ ok: false });
  });

  it('leaves amount fields out when absent, and keeps null and values as sent', () => {
    expect(ok()).toEqual({ ok: true, value: entry('id-1') });
    const absent = ok();
    expect(absent.ok && 'amount' in absent.value).toBe(false);
    expect(
      ok({
        amount: null,
        amountUnit: null,
        skeinGrams: null,
        skeinYards: null,
      }),
    ).toMatchObject({
      ok: true,
      value: {
        amount: null,
        amountUnit: null,
        skeinGrams: null,
        skeinYards: null,
      },
    });
    expect(
      ok({ amount: 0, amountUnit: 'oz', skeinGrams: 100.5, skeinYards: 364 }),
    ).toMatchObject({
      ok: true,
      value: {
        amount: 0,
        amountUnit: 'oz',
        skeinGrams: 100.5,
        skeinYards: 364,
      },
    });
    // Only the fields sent
    const some = ok({ amountUnit: 'g' });
    expect(some.ok && Object.keys(some.value)).not.toContain('amount');
  });

  it('takes skein units as sent, and refuses ones that make no sense', () => {
    expect(ok({ skeinWeightUnit: 'oz', skeinLengthUnit: 'yd' })).toMatchObject({
      ok: true,
      value: { skeinWeightUnit: 'oz', skeinLengthUnit: 'yd' },
    });
    expect(ok({ skeinWeightUnit: null, skeinLengthUnit: null })).toMatchObject({
      ok: true,
      value: { skeinWeightUnit: null, skeinLengthUnit: null },
    });
    const absent = ok({ skeinGrams: 100 });
    expect(absent.ok && 'skeinWeightUnit' in absent.value).toBe(false);
    for (const bad of [
      { skeinWeightUnit: 'm' },
      { skeinWeightUnit: 'skeins' },
      { skeinLengthUnit: 'g' },
      { skeinLengthUnit: 5 },
    ])
      expect(ok(bad), JSON.stringify(bad)).toMatchObject({
        ok: false,
        status: 400,
      });
  });

  it('accepts every amount unit, lengths included', () => {
    for (const amountUnit of ['skeins', 'g', 'oz', 'm', 'yd'])
      expect(ok({ amount: 320, amountUnit }), amountUnit).toMatchObject({
        ok: true,
        value: { amount: 320, amountUnit },
      });
  });

  it('refuses amounts that make no sense', () => {
    for (const bad of [
      { amount: -1 },
      { amount: 1e9 },
      { amount: Infinity },
      { amount: NaN },
      { amount: '5' },
      { amountUnit: 'lb' },
      { amountUnit: 5 },
      { skeinGrams: 0 },
      { skeinGrams: -5 },
      { skeinYards: 0 },
      { skeinYards: 1e9 },
      { skeinYards: '100' },
    ])
      expect(ok(bad), JSON.stringify(bad)).toMatchObject({
        ok: false,
        status: 400,
      });
  });

  it('keeps a name as given, since devices match it exactly', () => {
    expect(ok({ name: ' Café  Noir ' })).toMatchObject({
      ok: true,
      value: { name: ' Café  Noir ' },
    });
  });
});
