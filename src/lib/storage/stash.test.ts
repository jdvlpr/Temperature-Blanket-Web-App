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

import type { StashRecord } from '#lib/sync/protocol.js';
import { STASH_LIMIT } from '#lib/sync/protocol.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  myStash,
  collapseDuplicates,
  countGuestClashes,
  GUEST_OWNER,
  mergeGuestIntoAccount,
  sortStashYarns,
  StashStorage,
  type StashAmountInput,
  type StashEntry,
} from './stash.svelte';
import { account } from '#lib/accounts/summary.svelte.js';
import { buildCatalogIndex } from '#lib/stash/resolve.js';

const vi_mockStore = { data: new Map<string, unknown>() };

vi.mock('idb-keyval', () => ({
  get: vi.fn((key: string) => Promise.resolve(vi_mockStore.data.get(key))),
  update: vi.fn((key: string, updater: (old: unknown) => unknown) => {
    vi_mockStore.data.set(key, updater(vi_mockStore.data.get(key)));
    return Promise.resolve();
  }),
}));

vi.mock('$app/env', () => ({ browser: true, dev: true, version: '1.0.0' }));

const color = (
  brandId: string,
  yarnId: string,
  hex: string,
  name: string,
  extra: Record<string, unknown> = {},
) => ({
  brandId,
  yarnId,
  hex,
  name,
  brandName: brandId.toUpperCase(),
  yarnName: yarnId.toUpperCase(),
  ...extra,
});

const CATALOG = [
  color('b1', 'y1', '#111111', 'Alpha'),
  color('b1', 'y1', '#222222', 'Beta', { unavailable: true }),
  color('b1', 'y1', '#333333', 'Gamma'),
  color('b1', 'y2', '#444444', 'Delta'),
  color('a0', 'y9', '#555555', 'Epsilon'),
];
const [ALPHA, BETA, GAMMA, DELTA, EPSILON] = CATALOG;

/** All six amount fields, null where not given */
const amountInput = (given: Partial<StashAmountInput>): StashAmountInput => ({
  amount: null,
  amountUnit: null,
  skeinGrams: null,
  skeinYards: null,
  skeinWeightUnit: null,
  skeinLengthUnit: null,
  ...given,
});

const stored = (): StashEntry[] =>
  (vi_mockStore.data.get('stash_colorways') as StashEntry[]) ?? [];
const live = () => stored().filter((e) => !e.deleted);

const record = (overrides: Partial<StashRecord> = {}): StashRecord => ({
  entryId: 'e1',
  rev: 5,
  brandId: 'b1',
  yarnId: 'y1',
  hex: '#111111',
  name: 'Alpha',
  addedAt: 100,
  updatedAt: 100,
  deleted: false,
  ...overrides,
});

const entry = (
  id: string,
  c: { brandId: string; yarnId: string; hex: string; name: string },
  overrides: Partial<StashEntry> = {},
): StashEntry => ({
  entryId: id,
  brandId: c.brandId,
  yarnId: c.yarnId,
  hex: c.hex,
  name: c.name,
  addedAt: 100,
  updatedAt: 100,
  sync: { ownerUserId: 'u1', rev: 5, dirty: false },
  ...overrides,
});

describe('My Stash', () => {
  const originalOwner = StashStorage.syncOwner;
  let owner: string | null;

  beforeEach(async () => {
    vi_mockStore.data.clear();
    vi.stubGlobal('indexedDB', {});
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    owner = 'u1';
    StashStorage.syncOwner = () => owner;
    myStash.setCatalog(CATALOG);
    myStash.reset();
    await myStash.refresh();
  });

  afterEach(() => {
    vi.useRealTimers();
    StashStorage.syncOwner = originalOwner;
    StashStorage.onChange = undefined;
  });

  it('adds catalog colorways, which are then in the stash, and schedules a sync', async () => {
    const onChange = vi.fn();
    StashStorage.onChange = onChange;
    const result = await myStash.add([ALPHA, BETA]);
    expect(result).toMatchObject({
      ok: true,
      added: 2,
      removed: 0,
      alreadyThere: 0,
      notCatalog: 0,
    });
    expect(myStash.count).toBe(2);
    expect(myStash.has(ALPHA)).toBe(true);
    expect(myStash.has(GAMMA)).toBe(false);
    expect(live()[0]).toMatchObject({
      name: 'Alpha',
      hex: '#111111',
      addedAt: 1_000,
      sync: { ownerUserId: 'u1', rev: null, dirty: true },
    });
    expect(new Set(live().map((e) => e.entryId)).size).toBe(2);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('counts what it skips: already in, and not catalog colorways', async () => {
    await myStash.add([ALPHA]);
    const result = await myStash.add([
      ALPHA,
      GAMMA,
      GAMMA,
      { brandId: 'custom', yarnId: 'mine', hex: '#abcdef', name: 'Mine' },
    ]);
    expect(result).toMatchObject({
      ok: true,
      added: 1,
      alreadyThere: 1,
      notCatalog: 1,
    });
    expect(myStash.count).toBe(2);
  });

  it('adds a palette color that only matches the catalog by hex or legacy id', async () => {
    const result = await myStash.add([
      { brandId: 'b1', yarnId: 'y1', hex: '#111111', name: 'Old Alpha' },
    ]);
    expect(result).toMatchObject({ added: 1, notCatalog: 0 });
    expect(live()[0]).toMatchObject({ name: 'Alpha' });
    expect(
      myStash.has({
        brandId: 'b1',
        yarnId: 'y1',
        hex: '#111111',
        name: 'Old Alpha',
      }),
    ).toBe(true);
  });

  it('removes as tombstones that sync, and undoes both ways', async () => {
    const added = await myStash.add([ALPHA, BETA]);
    if (!added.ok) throw new Error('signed out');
    vi.setSystemTime(2_000);
    const removed = await myStash.remove([ALPHA]);
    expect(removed).toMatchObject({ added: 0, removed: 1 });
    expect(myStash.has(ALPHA)).toBe(false);
    expect(stored().find((e) => e.name === 'Alpha')).toMatchObject({
      deleted: true,
      updatedAt: 2_000,
      sync: { dirty: true },
    });

    vi.setSystemTime(3_000);
    if (!removed.ok) throw new Error('signed out');
    expect(await removed.undo()).toMatchObject({ added: 1, removed: 0 });
    expect(myStash.has(ALPHA)).toBe(true);
    expect(stored().find((e) => e.name === 'Alpha')).toMatchObject({
      updatedAt: 3_000,
      sync: { dirty: true },
    });
    expect(stored().find((e) => e.name === 'Alpha')?.deleted).toBeUndefined();

    // Undoing the add removes what it added
    expect(await added.undo()).toMatchObject({ removed: 2 });
    expect(myStash.count).toBe(0);
  });

  it("does nothing on Undo once that account isn't signed in", async () => {
    const removedBefore = await myStash.add([ALPHA]);
    if (!removedBefore.ok) throw new Error('signed out');
    const before = JSON.stringify(stored());

    owner = 'u2';
    expect(await removedBefore.undo()).toMatchObject({ added: 0, removed: 0 });
    owner = null;
    expect(await removedBefore.undo()).toMatchObject({ added: 0, removed: 0 });
    expect(JSON.stringify(stored())).toBe(before);
  });

  it('undoes a removal the account already confirmed, with the same entry id', async () => {
    await StashStorage.applyFromAccount('u1', [record()]);
    await myStash.refresh();
    const removed = await myStash.remove([ALPHA]);
    // The account knows: its record goes
    await StashStorage.settleUpload(
      'u1',
      1_000,
      record({ updatedAt: 1_000, deleted: true, rev: 9 }),
      true,
    );
    expect(stored()).toEqual([]);
    vi.setSystemTime(5_000);
    if (!removed.ok) throw new Error('signed out');
    await removed.undo();
    expect(live()).toMatchObject([
      { entryId: 'e1', updatedAt: 5_000, sync: { dirty: true } },
    ]);
  });

  it('sets an amount in one change, shows it on the yarn, and one Undo puts it back', async () => {
    await StashStorage.applyFromAccount('u1', [record()]);
    await myStash.refresh();
    const onChange = vi.fn();
    StashStorage.onChange = onChange;
    vi.setSystemTime(2_000);
    const set = await myStash.setAmount(
      'e1',
      amountInput({
        amount: 2.5,
        amountUnit: 'skeins',
        skeinGrams: 198,
        skeinYards: 364,
      }),
    );
    expect(set.ok).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(live()).toMatchObject([
      {
        amount: 2.5,
        amountUnit: 'skeins',
        skeinGrams: 198,
        skeinYards: 364,
        updatedAt: 2_000,
        sync: { dirty: true },
      },
    ]);
    expect(myStash.yarn('b1', 'y1')?.colorways[0]).toMatchObject({
      amount: 2.5,
      amountUnit: 'skeins',
    });

    // The same values again write nothing
    await myStash.setAmount(
      'e1',
      amountInput({
        amount: 2.5,
        amountUnit: 'skeins',
        skeinGrams: 198,
        skeinYards: 364,
      }),
    );
    expect(onChange).toHaveBeenCalledTimes(1);

    vi.setSystemTime(3_000);
    if (!set.ok) throw new Error('not set');
    await set.undo();
    // Back to nothing entered, as explicit nulls so the account clears them too
    expect(live()).toMatchObject([
      {
        amount: null,
        amountUnit: null,
        skeinGrams: null,
        skeinYards: null,
        updatedAt: 3_000,
        sync: { dirty: true },
      },
    ]);
  });

  it('keeps a skein size and its units for any amount, and no amount clears only the amount', async () => {
    await StashStorage.applyFromAccount('u1', [record()]);
    await myStash.refresh();
    await myStash.setAmount(
      'e1',
      amountInput({
        amount: 150,
        amountUnit: 'g',
        skeinGrams: 100,
        skeinYards: 200,
        skeinWeightUnit: 'oz',
        skeinLengthUnit: 'm',
      }),
    );
    // A size is kept for an amount in any unit, with the units it was typed in
    expect(live()[0]).toMatchObject({
      amount: 150,
      amountUnit: 'g',
      skeinGrams: 100,
      skeinYards: 200,
      skeinWeightUnit: 'oz',
      skeinLengthUnit: 'm',
    });
    // No amount clears the amount and its unit, not the size
    await myStash.setAmount(
      'e1',
      amountInput({
        amount: null,
        amountUnit: 'g',
        skeinGrams: 100,
        skeinWeightUnit: 'oz',
      }),
    );
    expect(live()[0]).toMatchObject({
      amount: null,
      amountUnit: null,
      skeinGrams: 100,
      skeinWeightUnit: 'oz',
    });
  });

  it('keeps a skein size for lengths too', async () => {
    await StashStorage.applyFromAccount('u1', [record()]);
    await myStash.refresh();
    await myStash.setAmount(
      'e1',
      amountInput({
        amount: 320,
        amountUnit: 'm',
        skeinGrams: 100,
        skeinYards: 200,
      }),
    );
    expect(live()[0]).toMatchObject({
      amount: 320,
      amountUnit: 'm',
      skeinGrams: 100,
      skeinYards: 200,
    });
  });

  it('sets amounts for several entries in one change, with one Undo for all', async () => {
    await StashStorage.applyFromAccount('u1', [
      record(),
      record({ entryId: 'e2', hex: '#333333', name: 'Gamma', rev: 6 }),
      record({
        entryId: 'e3',
        hex: '#222222',
        name: 'Beta',
        rev: 7,
        amount: 3,
        amountUnit: 'g',
      }),
    ]);
    await myStash.refresh();
    await myStash.setAmount(
      'e2',
      amountInput({
        amount: 1,
        amountUnit: 'skeins',
        skeinGrams: 50,
        skeinYards: 100,
      }),
    );
    const onChange = vi.fn();
    StashStorage.onChange = onChange;
    vi.setSystemTime(2_000);
    const set = await myStash.setAmounts(['e1', 'e2', 'e3'], {
      amount: 2,
      amountUnit: 'skeins',
      skeinGrams: 198,
    });
    if (!set.ok) throw new Error('not set');
    expect(set).toMatchObject({ applied: 3 });
    expect(onChange).toHaveBeenCalledTimes(1);
    const byId = (id: string) => live().find((e) => e.entryId === id);
    // Fields not in the patch stay as each entry has them
    expect(byId('e1')).toMatchObject({
      amount: 2,
      amountUnit: 'skeins',
      skeinGrams: 198,
      updatedAt: 2_000,
      sync: { dirty: true },
    });
    expect(byId('e2')).toMatchObject({ skeinGrams: 198, skeinYards: 100 });

    vi.setSystemTime(3_000);
    await set.undo();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(byId('e1')).toMatchObject({
      amount: null,
      amountUnit: null,
      skeinGrams: null,
      updatedAt: 3_000,
    });
    expect(byId('e2')).toMatchObject({
      amount: 1,
      amountUnit: 'skeins',
      skeinGrams: 50,
      skeinYards: 100,
    });
    expect(byId('e3')).toMatchObject({ amount: 3, amountUnit: 'g' });
  });

  it('a skein size alone leaves the amounts, in any unit, and a batch keeps the units it was typed in', async () => {
    await StashStorage.applyFromAccount('u1', [
      record({ amount: 2, amountUnit: 'skeins', skeinYards: 90 }),
      record({
        entryId: 'e2',
        hex: '#333333',
        name: 'Gamma',
        rev: 6,
        amount: 150,
        amountUnit: 'g',
      }),
      record({ entryId: 'e3', hex: '#222222', name: 'Beta', rev: 7 }),
    ]);
    await myStash.refresh();
    const onChange = vi.fn();
    StashStorage.onChange = onChange;
    const size = await myStash.setAmounts(['e1', 'e2', 'e3'], {
      skeinGrams: 100,
      skeinWeightUnit: 'oz',
    });
    if (!size.ok) throw new Error('not set');
    expect(size).toMatchObject({ applied: 3 });
    const byId = (id: string) => live().find((e) => e.entryId === id);
    // Amounts are untouched; the other part of the size is kept
    expect(byId('e1')).toMatchObject({
      amount: 2,
      skeinGrams: 100,
      skeinYards: 90,
      skeinWeightUnit: 'oz',
    });
    expect(byId('e2')).toMatchObject({
      amount: 150,
      amountUnit: 'g',
      skeinGrams: 100,
      skeinWeightUnit: 'oz',
    });
    expect(byId('e3')).toMatchObject({ skeinGrams: 100 });
    expect(byId('e3')?.amount ?? null).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(1);

    // An amount in grams keeps the size
    await myStash.setAmounts(['e1'], { amount: 5, amountUnit: 'g' });
    expect(byId('e1')).toMatchObject({
      amount: 5,
      amountUnit: 'g',
      skeinGrams: 100,
      skeinYards: 90,
    });

    // Undo puts the size and its units back
    await size.undo();
    expect(byId('e3')).toMatchObject({
      skeinGrams: null,
      skeinWeightUnit: null,
    });

    // Nothing differs: nothing written
    onChange.mockClear();
    await myStash.setAmounts(['e1'], { amount: 2, amountUnit: 'skeins' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('batch amounts say so when signed out or none of the entries is there', async () => {
    expect(
      await myStash.setAmounts(['nope'], { amount: 1, amountUnit: 'g' }),
    ).toEqual({ ok: false, reason: 'not-found' });
    await StashStorage.applyFromAccount('u1', [record()]);
    await myStash.refresh();
    const set = await myStash.setAmounts(['e1'], {
      amount: 1,
      amountUnit: 'g',
    });
    if (!set.ok) throw new Error('not set');
    const before = JSON.stringify(stored());
    owner = 'u2';
    await set.undo();
    expect(JSON.stringify(stored())).toBe(before);
    // Signed out, the account's entries aren't the guest's to change
    owner = null;
    expect(
      await myStash.setAmounts(['e1'], { amount: 2, amountUnit: 'g' }),
    ).toEqual({ ok: false, reason: 'not-found' });
  });

  it('says so for a colorway that is gone or when signed out, and Undo does nothing for another account', async () => {
    expect(
      await myStash.setAmount(
        'nope',
        amountInput({
          amount: 1,
          amountUnit: 'skeins',
          skeinGrams: null,
          skeinYards: null,
        }),
      ),
    ).toEqual({ ok: false, reason: 'not-found' });
    await StashStorage.applyFromAccount('u1', [record()]);
    await myStash.refresh();
    const set = await myStash.setAmount(
      'e1',
      amountInput({
        amount: 1,
        amountUnit: 'skeins',
        skeinGrams: null,
        skeinYards: null,
      }),
    );
    if (!set.ok) throw new Error('not set');
    const before = JSON.stringify(stored());
    owner = 'u2';
    await set.undo();
    expect(JSON.stringify(stored())).toBe(before);
    owner = null;
    expect(
      await myStash.setAmount(
        'e1',
        amountInput({
          amount: 3,
          amountUnit: 'skeins',
          skeinGrams: null,
          skeinYards: null,
        }),
      ),
    ).toEqual({ ok: false, reason: 'not-found' });
  });

  it('takes amounts in from the account, and leaves them missing when an older server sends none', async () => {
    await StashStorage.applyFromAccount('u1', [
      record({ entryId: 'a', amount: 3, amountUnit: 'oz', skeinGrams: null }),
      record({ entryId: 'b', hex: '#222222', name: 'Beta' }),
    ]);
    const [a, b] = stored();
    expect(a).toMatchObject({
      amount: 3,
      amountUnit: 'oz',
      skeinGrams: null,
    });
    expect('amount' in b).toBe(false);
  });

  it('applies adds and removes together, in one undo', async () => {
    await myStash.add([ALPHA, BETA]);
    const result = await myStash.apply({
      add: [GAMMA, DELTA],
      remove: [ALPHA],
    });
    expect(result).toMatchObject({ ok: true, added: 2, removed: 1 });
    expect(myStash.yarns.map((y) => y.yarnId)).toEqual(['y1', 'y2']);
    if (!result.ok) throw new Error('signed out');
    await result.undo();
    expect(myStash.has(ALPHA)).toBe(true);
    expect(myStash.has(GAMMA)).toBe(false);
    expect(myStash.has(DELTA)).toBe(false);
  });

  it('stops at the limit, saying how many it refused, and removing makes room', async () => {
    vi_mockStore.data.set(
      'stash_colorways',
      Array.from({ length: STASH_LIMIT - 1 }, (_, i) =>
        entry(`seed-${i}`, {
          brandId: 'seed',
          yarnId: 'y',
          hex: '#000000',
          name: `S${i}`,
        }),
      ),
    );
    await myStash.refresh();
    const result = await myStash.add([ALPHA, BETA]);
    expect(result).toMatchObject({ added: 1, refusedForLimit: 1 });
    expect(myStash.count).toBe(STASH_LIMIT);
    expect(myStash.full).toBe(true);

    const swap = await myStash.apply({ remove: [ALPHA], add: [GAMMA] });
    expect(swap).toMatchObject({ added: 1, removed: 1, refusedForLimit: 0 });
  });

  it('groups a not listed entry with a legacy yarn id under the current yarn id', async () => {
    myStash.setCatalog([
      ...CATALOG,
      color('drops', 'baby_merino', '#aaaaaa', 'Sky'),
    ]);
    vi_mockStore.data.set('stash_colorways', [
      entry('1', {
        brandId: 'drops',
        yarnId: 'baby_merino',
        hex: '#aaaaaa',
        name: 'Sky',
      }),
      entry('2', {
        brandId: 'drops',
        yarnId: 'baby-merino',
        hex: '#bbbbbb',
        name: 'Discontinued',
      }),
    ]);
    await myStash.refresh();
    expect(myStash.yarns.map((y) => [y.yarnId, y.yarnName])).toEqual([
      ['baby_merino', 'BABY_MERINO'],
    ]);
    expect(
      myStash.yarns[0].colorways.map((c) => [c.name, c.yarnId, c.listed]),
    ).toEqual([
      ['Discontinued', 'baby_merino', false],
      ['Sky', 'baby_merino', true],
    ]);
  });

  it('lists by brand then yarn, with current names, and not listed entries as saved', async () => {
    vi_mockStore.data.set('stash_colorways', [
      entry('1', GAMMA),
      entry('2', {
        brandId: 'b1',
        yarnId: 'y1',
        hex: '#222222',
        name: 'Old Beta',
      }),
      entry('3', EPSILON, { addedAt: 300 }),
      entry('4', {
        brandId: 'gone',
        yarnId: 'old_yarn',
        hex: '#999999',
        name: 'Lost',
      }),
    ]);
    await myStash.refresh();
    const yarns = myStash.yarns;
    expect(yarns.map((y) => [y.brandName, y.yarnName])).toEqual([
      ['A0', 'Y9'],
      ['B1', 'Y1'],
      ['Gone', 'Old Yarn'],
    ]);
    const b1 = yarns[1];
    expect(b1.colorways.map((c) => [c.name, c.listed, c.unavailable])).toEqual([
      ['Beta', true, true],
      ['Gamma', true, false],
    ]);
    const lost = yarns[2].colorways[0];
    expect(lost).toMatchObject({
      name: 'Lost',
      hex: '#999999',
      listed: false,
      colorway: null,
    });
    expect(myStash.yarn('b1', 'y1')?.colorways).toHaveLength(2);
    expect(sortStashYarns(yarns, 'recent')[0].yarnId).toBe('y9');
    // Not listed matches nothing
    expect(
      myStash.has({
        brandId: 'gone',
        yarnId: 'old_yarn',
        hex: '#999999',
        name: 'Lost',
      }),
    ).toBe(false);
  });

  it('removes an entry no longer listed by its id', async () => {
    vi_mockStore.data.set('stash_colorways', [
      entry('lost', {
        brandId: 'gone',
        yarnId: 'y',
        hex: '#999999',
        name: 'Lost',
      }),
    ]);
    await myStash.refresh();
    expect(await myStash.removeEntries(['lost'])).toMatchObject({ removed: 1 });
    expect(myStash.count).toBe(0);
  });

  it('never rewrites a renamed or re-sampled entry: it stays as saved and shows the catalog’s name', async () => {
    const stale = [
      entry('r', {
        brandId: 'b1',
        yarnId: 'y1',
        hex: '#222222',
        name: 'Old Beta',
      }),
      entry('s', {
        brandId: 'b1',
        yarnId: 'y1',
        hex: '#333300',
        name: 'Gamma',
      }),
    ];
    vi_mockStore.data.set('stash_colorways', stale);
    vi.setSystemTime(7_000);
    const onChange = vi.fn();
    StashStorage.onChange = onChange;
    await myStash.refresh();
    expect(stored()).toEqual(stale);
    expect(onChange).not.toHaveBeenCalled();
    // Resolved on read
    expect(myStash.yarns[0].colorways.map((c) => [c.name, c.hex])).toEqual([
      ['Beta', '#222222'],
      ['Gamma', '#333333'],
    ]);
    expect(myStash.has(BETA)).toBe(true);
    expect(myStash.has(GAMMA)).toBe(true);
  });

  it('collapses two entries for one colorway: the earliest addedAt stays, the entry id breaks a tie', () => {
    const all = [
      entry('late', ALPHA, { addedAt: 500 }),
      entry('early', ALPHA, { addedAt: 200 }),
      entry('renamed', { ...ALPHA, name: 'Old Alpha' }, { addedAt: 900 }),
      entry('other', BETA),
      entry('theirs', ALPHA, {
        addedAt: 1,
        sync: { ownerUserId: 'u2', rev: 1, dirty: false },
      }),
    ];
    const index = buildCatalogIndex(CATALOG);
    const next = collapseDuplicates(all, 'u1', index, 9_000);
    const byId = Object.fromEntries(next.map((e) => [e.entryId, e]));
    expect(byId.early.deleted).toBeUndefined();
    expect(byId.late).toMatchObject({
      deleted: true,
      updatedAt: 9_000,
      sync: { dirty: true },
    });
    expect(byId.renamed).toMatchObject({ deleted: true });
    expect(byId.other.deleted).toBeUndefined();
    // Another account's entry is left alone
    expect(byId.theirs).toBe(all[4]);
    // Nothing to do: the same array comes back
    expect(collapseDuplicates(next, 'u1', index, 9_001)).toBe(next);
  });

  it('keeps the same copy on every device, whatever order they hold them in', () => {
    const index = buildCatalogIndex(CATALOG);
    const a = entry('aaa', ALPHA, { addedAt: 300 });
    const b = entry('bbb', ALPHA, { addedAt: 300 });
    const kept = (all: StashEntry[]) =>
      collapseDuplicates(all, 'u1', index)
        .filter((e) => !e.deleted)
        .map((e) => e.entryId);
    expect(kept([a, b])).toEqual(['aaa']);
    expect(kept([b, a])).toEqual(['aaa']);
  });

  it('collapses duplicates that are no longer listed by what they say', () => {
    const lost = { brandId: 'gone', yarnId: 'y', hex: '#999999', name: 'Lost' };
    const next = collapseDuplicates(
      [entry('a', lost, { addedAt: 2 }), entry('b', lost, { addedAt: 1 })],
      'u1',
      buildCatalogIndex(CATALOG),
    );
    expect(next.filter((e) => e.deleted).map((e) => e.entryId)).toEqual(['a']);
  });

  it('keeps a guest’s stash in this browser, never to upload, and drops its removals at once', async () => {
    owner = null;
    await myStash.refresh();
    expect(myStash.guest).toBe(true);
    expect(myStash.signedIn).toBe(false);
    const added = await myStash.add([ALPHA, BETA]);
    expect(added).toMatchObject({ ok: true, added: 2 });
    expect(stored().map((e) => e.sync)).toEqual([
      { ownerUserId: GUEST_OWNER, rev: null, dirty: false },
      { ownerUserId: GUEST_OWNER, rev: null, dirty: false },
    ]);
    expect(myStash.count).toBe(2);
    expect(myStash.has(ALPHA)).toBe(true);
    const set = await myStash.setAmount(
      stored()[0].entryId,
      amountInput({ amount: 2, amountUnit: 'skeins' }),
    );
    expect(set.ok).toBe(true);
    expect(stored()[0]).toMatchObject({ amount: 2, sync: { dirty: false } });

    const removed = await myStash.remove([BETA]);
    if (!removed.ok) throw new Error('not removed');
    expect(stored().map((e) => e.name)).toEqual(['Alpha']);
    await removed.undo();
    expect(myStash.has(BETA)).toBe(true);
    expect(stored().every((e) => !e.deleted && !e.sync.dirty)).toBe(true);
    expect(await StashStorage.guestCount()).toBe(2);
  });

  it('shows the account’s stash or the guest’s, never both', async () => {
    await myStash.add([ALPHA]);
    expect(myStash.has(ALPHA)).toBe(true);
    // Signed out: until read again, nothing (the account's entries stay hidden)
    owner = null;
    expect(myStash.ready).toBe(false);
    expect(myStash.has(ALPHA)).toBe(false);
    expect(myStash.count).toBe(0);
    expect(myStash.yarns).toEqual([]);
    await myStash.refresh();
    expect(myStash.ready).toBe(true);
    expect(myStash.count).toBe(0);
    await myStash.add([BETA]);
    expect(myStash.has(BETA)).toBe(true);
    // Signed in again: the account's, not the guest's
    owner = 'u1';
    await myStash.refresh();
    expect(myStash.has(ALPHA)).toBe(true);
    expect(myStash.has(BETA)).toBe(false);
    expect(myStash.count).toBe(1);
  });

  it('shows and changes nothing while it isn’t known yet who is signed in', async () => {
    owner = null;
    account.pending = true;
    try {
      expect(StashStorage.currentOwner()).toBeNull();
      expect(await myStash.add([ALPHA])).toEqual({
        ok: false,
        reason: 'not-ready',
      });
      await myStash.refresh();
      expect(myStash.ready).toBe(false);
      expect(stored()).toEqual([]);
    } finally {
      account.pending = false;
    }
  });

  it('hides another account’s entries in a shared browser', async () => {
    vi_mockStore.data.set('stash_colorways', [
      entry('mine', ALPHA),
      entry('theirs', BETA, {
        sync: { ownerUserId: 'u2', rev: 1, dirty: false },
      }),
    ]);
    await myStash.refresh();
    expect(myStash.count).toBe(1);
    expect(myStash.has(BETA)).toBe(false);
  });
});

describe('StashStorage sync', () => {
  const originalOwner = StashStorage.syncOwner;
  beforeEach(() => {
    vi_mockStore.data.clear();
    vi.stubGlobal('indexedDB', {});
    StashStorage.syncOwner = () => 'u1';
  });
  afterEach(() => {
    StashStorage.syncOwner = originalOwner;
  });

  const put = (...entries: StashEntry[]) =>
    vi_mockStore.data.set('stash_colorways', entries);
  const dirty = (): StashEntry['sync'] => ({
    ownerUserId: 'u1',
    rev: 3,
    dirty: true,
  });

  it('takes in the account’s entries, keeping a newer change made here', async () => {
    put(
      entry('mine', ALPHA, {
        name: 'Edited here',
        updatedAt: 500,
        sync: dirty(),
      }),
      entry('old', BETA, { updatedAt: 100 }),
      entry('gone', GAMMA),
    );
    await StashStorage.applyFromAccount('u1', [
      record({ entryId: 'mine', rev: 8, updatedAt: 400, name: 'Alpha' }),
      record({
        entryId: 'old',
        rev: 9,
        updatedAt: 600,
        name: 'Beta renamed',
        hex: '#222222',
      }),
      record({ entryId: 'gone', rev: 10, deleted: true, updatedAt: 700 }),
      record({
        entryId: 'new',
        rev: 11,
        name: 'Delta',
        hex: '#444444',
        yarnId: 'y2',
      }),
    ]);
    const byId = Object.fromEntries(stored().map((e) => [e.entryId, e]));
    expect(byId.mine).toMatchObject({
      name: 'Edited here',
      sync: { rev: 8, dirty: true },
    });
    expect(byId.old).toMatchObject({
      name: 'Beta renamed',
      sync: { rev: 9, dirty: false },
    });
    expect(byId.gone).toBeUndefined();
    expect(byId.new).toMatchObject({
      name: 'Delta',
      sync: { rev: 11, dirty: false },
    });
  });

  it('settles an upload, takes the account’s newer copy, and keeps a change made meanwhile', async () => {
    put(
      entry('a', ALPHA, { updatedAt: 200, sync: dirty() }),
      entry('b', BETA, { updatedAt: 200, sync: dirty() }),
      entry('c', GAMMA, { updatedAt: 250, sync: dirty() }),
    );
    await StashStorage.settleUpload(
      'u1',
      200,
      record({ entryId: 'a', rev: 12, updatedAt: 200 }),
      true,
    );
    await StashStorage.settleUpload(
      'u1',
      200,
      record({
        entryId: 'b',
        rev: 13,
        updatedAt: 900,
        name: 'Beta from elsewhere',
        hex: '#222222',
      }),
      false,
    );
    // Changed again after sending (200): stays to send
    await StashStorage.settleUpload(
      'u1',
      200,
      record({ entryId: 'c', rev: 14 }),
      true,
    );
    const byId = Object.fromEntries(stored().map((e) => [e.entryId, e]));
    expect(byId.a.sync).toEqual({ ownerUserId: 'u1', rev: 12, dirty: false });
    expect(byId.b).toMatchObject({
      name: 'Beta from elsewhere',
      sync: { rev: 13, dirty: false },
    });
    expect(byId.c.sync).toEqual({ ownerUserId: 'u1', rev: 14, dirty: true });
  });

  it('drops an entry once the account confirms its removal, and one it refused', async () => {
    put(
      entry('a', ALPHA, { deleted: true, updatedAt: 200, sync: dirty() }),
      entry('b', BETA, { updatedAt: 200, sync: dirty() }),
    );
    await StashStorage.settleUpload(
      'u1',
      200,
      record({ entryId: 'a', deleted: true, rev: 20 }),
      true,
    );
    await StashStorage.refuse('u1', 'b', 200);
    expect(stored()).toEqual([]);
  });

  it('after a full resync forgets what the account lost, unless changed here', async () => {
    put(
      entry('kept', ALPHA),
      entry('lost', BETA),
      entry('mine', GAMMA, { sync: dirty() }),
      entry('new', DELTA, {
        sync: { ownerUserId: 'u1', rev: null, dirty: true },
      }),
      entry('theirs', EPSILON, {
        sync: { ownerUserId: 'u2', rev: 4, dirty: false },
      }),
    );
    await StashStorage.forgetMissing('u1', new Set(['kept']));
    const byId = Object.fromEntries(stored().map((e) => [e.entryId, e]));
    expect(Object.keys(byId).sort()).toEqual(['kept', 'mine', 'new', 'theirs']);
    expect(byId.mine.sync.rev).toBeNull();
  });

  it('leaves the browser on sign-out unless not uploaded yet; becomes the guest’s on account deletion', async () => {
    put(
      entry('clean', ALPHA),
      entry('unsent', BETA, { sync: dirty() }),
      entry('theirs', GAMMA, {
        sync: { ownerUserId: 'u2', rev: 4, dirty: false },
      }),
    );
    await StashStorage.leaveAccount('u1', false);
    expect(
      stored()
        .map((e) => e.entryId)
        .sort(),
    ).toEqual(['theirs', 'unsent']);
    await StashStorage.leaveAccount('u1', true);
    expect(
      stored().map((e) => [e.entryId, e.sync.ownerUserId, e.sync.dirty]),
    ).toEqual([
      ['unsent', GUEST_OWNER, false],
      ['theirs', 'u2', false],
    ]);
  });
});

describe('Adding a guest’s stash to an account', () => {
  const index = buildCatalogIndex(CATALOG);
  const guest = (
    id: string,
    c: Parameters<typeof entry>[1],
    overrides: Partial<StashEntry> = {},
  ) =>
    entry(id, c, {
      sync: { ownerUserId: GUEST_OWNER, rev: null, dirty: false },
      ...overrides,
    });

  it('keeps the account’s entry for a colorway both have, filling in only what it lacks', () => {
    const all = [
      entry('acct-a', ALPHA),
      entry('acct-b', BETA, { amount: 5, amountUnit: 'g' }),
      guest('g-a', ALPHA, {
        amount: 2,
        amountUnit: 'skeins',
        skeinGrams: 50,
        skeinYards: 100,
        skeinWeightUnit: 'g',
        skeinLengthUnit: 'yd',
      }),
      guest('g-b', BETA, { amount: 9, amountUnit: 'oz' }),
      guest('g-c', GAMMA, { addedAt: 50 }),
    ];
    const { all: next, result } = mergeGuestIntoAccount(
      all,
      'u1',
      index,
      1_000,
    );
    expect(result).toEqual({ added: 1, merged: 2, filled: 1, overLimit: 0 });
    const byId = Object.fromEntries(next.map((e) => [e.entryId, e]));
    expect(Object.keys(byId).sort()).toEqual(['acct-a', 'acct-b', 'g-c']);
    expect(byId['acct-a']).toMatchObject({
      amount: 2,
      amountUnit: 'skeins',
      skeinGrams: 50,
      skeinYards: 100,
      sync: { ownerUserId: 'u1', dirty: true },
    });
    // The account's amount wins
    expect(byId['acct-b']).toMatchObject({ amount: 5, amountUnit: 'g' });
    expect(byId['acct-b'].sync.dirty).toBe(false);
    expect(byId['g-c']).toMatchObject({
      addedAt: 50,
      sync: { ownerUserId: 'u1', rev: null, dirty: true },
    });
  });

  it('counts the guest’s colorways the account already has, each once', () => {
    const all = [
      entry('acct-a', ALPHA),
      entry('acct-gone', GAMMA, { deleted: true }),
      guest('g-a', ALPHA),
      guest('g-a2', ALPHA),
      guest('g-b', BETA),
      guest('g-c', GAMMA),
    ];
    expect(countGuestClashes(all, 'u1', index)).toBe(1);
    expect(countGuestClashes(all, 'u2', index)).toBe(0);
  });

  it('sums up the guest’s stash for the dialog', async () => {
    vi_mockStore.data.set('stash_colorways', [
      guest('g2', BETA, { addedAt: 2 }),
      guest('g1', ALPHA, { addedAt: 1 }),
      guest('g3', DELTA, { addedAt: 3 }),
      entry('acct', GAMMA),
    ]);
    vi.stubGlobal('indexedDB', {});
    expect(await StashStorage.guestSummary(2)).toEqual({
      colorways: 3,
      yarns: 2,
      hexes: ['#111111', '#222222'],
    });
  });

  it('collapses the guest’s own duplicates, and changes nothing with no guest stash', () => {
    const { all: next, result } = mergeGuestIntoAccount(
      [guest('g1', ALPHA, { addedAt: 1 }), guest('g2', ALPHA, { addedAt: 2 })],
      'u1',
      index,
    );
    expect(result).toMatchObject({ added: 1, merged: 1 });
    expect(next.map((e) => e.entryId)).toEqual(['g1']);
    const none = [entry('acct', ALPHA)];
    expect(mergeGuestIntoAccount(none, 'u1', index).all).toBe(none);
  });

  it('stops at the limit, leaving the rest as the guest’s', () => {
    const full = Array.from({ length: STASH_LIMIT }, (_, i) =>
      entry(`a${i}`, {
        brandId: 'x',
        yarnId: 'y',
        hex: '#000000',
        name: `N${i}`,
      }),
    );
    const { all: next, result } = mergeGuestIntoAccount(
      [...full, guest('g', GAMMA)],
      'u1',
      index,
    );
    expect(result).toMatchObject({ added: 0, overLimit: 1 });
    expect(next.find((e) => e.entryId === 'g')?.sync.ownerUserId).toBe(
      GUEST_OWNER,
    );
  });
});
