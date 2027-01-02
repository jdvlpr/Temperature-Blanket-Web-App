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

// My Stash on this device: the catalog colorways someone owns, kept in IndexedDB
// like saved palettes. Every entry carries its owner: an account's sync with it
// (see $lib/sync); signed out, a guest's stash is this browser's own
// (GUEST_OWNER), never sent anywhere, and stays hidden while someone is signed
// in until it's added to their account. The matching of entries to catalog
// colorways is in $lib/stash/resolve.

import { browser } from '$app/env';
import { account } from '#lib/accounts/summary.svelte.js';
import { LEGACY_YARN_IDS } from '#lib/data/yarns/legacy-yarn-ids.js';
import {
  buildCatalogIndex,
  colorwayKey,
  inStash,
  isColorwayRef,
  resolveEntry,
  stashKeys,
  type CatalogIndex,
  type ColorwayRef,
} from '#lib/stash/resolve.js';
import {
  STASH_LIMIT,
  STASH_LIMIT_MESSAGE,
  type StashAmountUnit,
  type StashRecord,
  type StashSkeinLengthUnit,
  type StashSkeinWeightUnit,
} from '#lib/sync/protocol.js';
import type { Color } from '#lib/types/yarn-types.js';
import { colorwayTitle } from '#lib/utils/colorway-name.js';
import { get, update } from 'idb-keyval';
import { untrack } from 'svelte';

export { STASH_LIMIT, STASH_LIMIT_MESSAGE };

/** Present on every entry: the account it belongs to (see $lib/sync) */
export type StashSyncState = {
  /** The account's ID, or GUEST_OWNER for this browser's own (signed out) */
  ownerUserId: string;
  /** The account's revision this copy is based on; null until first uploaded */
  rev: number | null;
  /** Changed here since the last upload */
  dirty: boolean;
};

export type StashEntry = {
  /** Internal id, made here. Never put it in a URL. */
  entryId: string;
  brandId: string;
  yarnId: string;
  /** Lowercase #rrggbb, as saved (matched to the catalog on every read) */
  hex: string;
  /** As saved (matched to the catalog on every read) */
  name: string;
  /** Milliseconds since the epoch, like the updatedAt in $lib/sync */
  addedAt: number;
  updatedAt: number;
  /** Removed. Set instead of dropping the entry, so the removal syncs; the entry goes once the account knows */
  deleted?: true;
  /**
   * How much there is, as typed (see $lib/stash/amounts). Missing (not null) on
   * entries from before amounts and on new ones, and then left out of uploads, so
   * the account's value is never wiped by a copy that doesn't know it; null
   * (cleared here) uploads as an explicit clear.
   */
  amount?: number | null;
  amountUnit?: StashAmountUnit | null;
  /** One skein's weight and length for amounts in skeins; null: the catalog's default */
  skeinGrams?: number | null;
  skeinYards?: number | null;
  /** The units the skein size was typed in; null: the units preference */
  skeinWeightUnit?: StashSkeinWeightUnit | null;
  skeinLengthUnit?: StashSkeinLengthUnit | null;
  sync: StashSyncState;
};

/** The amount fields as the editor sets them: all four at once, null for "not set" */
export type StashAmountInput = {
  amount: number | null;
  amountUnit: StashAmountUnit | null;
  skeinGrams: number | null;
  skeinYards: number | null;
  skeinWeightUnit: StashSkeinWeightUnit | null;
  skeinLengthUnit: StashSkeinLengthUnit | null;
};

/** The amount fields a batch sets: only what is present is applied, the rest stays as each entry has it; a skein field set to null clears it */
export type StashAmountPatch = Partial<{
  /** null removes the amount */
  amount: number | null;
  amountUnit: StashAmountUnit | null;
  skeinGrams: number | null;
  skeinYards: number | null;
  skeinWeightUnit: StashSkeinWeightUnit | null;
  skeinLengthUnit: StashSkeinLengthUnit | null;
}>;

/** A patch that clears the colorways' own skein size (the yarn's size is used instead) */
export const CLEAR_OWN_SKEIN: StashAmountPatch = {
  skeinGrams: null,
  skeinYards: null,
  skeinWeightUnit: null,
  skeinLengthUnit: null,
};

const STASH_KEY = 'stash_colorways';

/**
 * The owner of a guest's entries: this browser's own stash, kept signed out.
 * No account ID is empty, so sync (which goes by the account's ID) never
 * sends them, and leaving an account never touches them.
 */
export const GUEST_OWNER = '';

const newId = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // randomUUID only exists in secure contexts (e.g. not plain http on a LAN)
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

/** A later time than the entry's last change, even in the same millisecond */
const after = (entry: StashEntry, now: number) =>
  Math.max(now, entry.updatedAt + 1);

const fromRecord = (record: StashRecord, userId: string): StashEntry => ({
  entryId: record.entryId,
  brandId: record.brandId,
  yarnId: record.yarnId,
  hex: record.hex,
  name: record.name,
  addedAt: record.addedAt,
  updatedAt: record.updatedAt,
  // Left missing when an older server doesn't send them (see StashEntry)
  ...(record.amount !== undefined && { amount: record.amount }),
  ...(record.amountUnit !== undefined && { amountUnit: record.amountUnit }),
  ...(record.skeinGrams !== undefined && { skeinGrams: record.skeinGrams }),
  ...(record.skeinYards !== undefined && { skeinYards: record.skeinYards }),
  ...(record.skeinWeightUnit !== undefined && {
    skeinWeightUnit: record.skeinWeightUnit,
  }),
  ...(record.skeinLengthUnit !== undefined && {
    skeinLengthUnit: record.skeinLengthUnit,
  }),
  sync: { ownerUserId: userId, rev: record.rev, dirty: false },
});

const AMOUNT_KEYS = [
  'amount',
  'amountUnit',
  'skeinGrams',
  'skeinYards',
  'skeinWeightUnit',
  'skeinLengthUnit',
] as const;

/** An entry's four amount fields, null where none (what the editor shows and Undo restores) */
const amountOf = (entry: StashEntry): StashAmountInput => ({
  amount: entry.amount ?? null,
  amountUnit: entry.amountUnit ?? null,
  skeinGrams: entry.skeinGrams ?? null,
  skeinYards: entry.skeinYards ?? null,
  skeinWeightUnit: entry.skeinWeightUnit ?? null,
  skeinLengthUnit: entry.skeinLengthUnit ?? null,
});

/**
 * No amount means no unit. A skein size (and the units it was typed in) is kept
 * whatever the amount is, in any unit: it is the colorway's own, and Yarn
 * Needed uses it when the amount is in skeins or a length.
 */
function tidyAmount(input: StashAmountInput): StashAmountInput {
  return input.amount === null || input.amountUnit === null
    ? { ...input, amount: null, amountUnit: null }
    : input;
}

/** An entry as a change here: marked changed (to upload, a guest's never), with a newer time */
const changed = (
  entry: StashEntry,
  now: number,
  fields: Partial<StashEntry> = {},
): StashEntry => ({
  ...entry,
  ...fields,
  updatedAt: after(entry, now),
  sync: { ...entry.sync, dirty: entry.sync.ownerUserId !== GUEST_OWNER },
});

/** Which catalog colorway (by key) each entry stands for; its own stored one when not listed */
function identityOf(index: CatalogIndex<ColorwayRef>, entry: StashEntry) {
  const resolution = resolveEntry(index, entry);
  return resolution.status === 'listed'
    ? { key: colorwayKey(resolution.colorway), resolution }
    : { key: colorwayKey(entry), resolution };
}

/**
 * Tombstones duplicates: two entries for one colorway (two devices added it
 * offline) keep the earliest `addedAt`, and the entry ID breaks a tie, so every
 * device keeps the same copy and none tombstones the other's. Only the owner's
 * live entries. Entries are never rewritten to the catalog's current name or
 * hex: they stay as saved and are matched to the catalog on every read, so
 * devices with different catalog versions never fight over a row. Returns the
 * same array when there are no duplicates.
 */
export function collapseDuplicates(
  all: StashEntry[],
  owner: string,
  index: CatalogIndex<ColorwayRef>,
  now = Date.now(),
): StashEntry[] {
  const mine = all
    .filter((e) => !e.deleted && e.sync.ownerUserId === owner)
    .map((e) => ({ e, key: identityOf(index, e).key }))
    .sort(
      (a, b) =>
        a.e.addedAt - b.e.addedAt || (a.e.entryId < b.e.entryId ? -1 : 1),
    );

  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  const seen = new Set<string>();
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  const removed = new Map<string, StashEntry>();
  for (const { e, key } of mine) {
    if (seen.has(key))
      removed.set(e.entryId, changed(e, now, { deleted: true }));
    else seen.add(key);
  }
  return removed.size ? all.map((e) => removed.get(e.entryId) ?? e) : all;
}

/** What adding a guest's stash to an account did */
export type GuestMerge = {
  /** Colorways that became the account's */
  added: number;
  /** Colorways the account already had: the account's entry stays */
  merged: number;
  /** Of those, how many took the guest's amount or skein size, which the account's lacked */
  filled: number;
  /** Not added, the account being full: they stay this browser's own */
  overLimit: number;
};

/**
 * The guest's live entries join the account's (`userId`), oldest first. A
 * colorway the account already has keeps the account's entry: the guest's goes,
 * and its amount (with its unit) and skein size fill in only where the
 * account's has none. Others become the account's, to upload, until it holds
 * STASH_LIMIT; the rest stay the guest's. Returns the same array when nothing
 * changes.
 */
export function mergeGuestIntoAccount(
  all: StashEntry[],
  userId: string,
  index: CatalogIndex<ColorwayRef>,
  now = Date.now(),
): { all: StashEntry[]; result: GuestMerge } {
  const result: GuestMerge = { added: 0, merged: 0, filled: 0, overLimit: 0 };
  const guest = all
    .filter((e) => !e.deleted && e.sync.ownerUserId === GUEST_OWNER)
    .sort((a, b) => a.addedAt - b.addedAt || (a.entryId < b.entryId ? -1 : 1));
  if (!guest.length || userId === GUEST_OWNER) return { all, result };

  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  const byKey = new Map<string, StashEntry>();
  let liveCount = 0;
  for (const e of all) {
    if (e.deleted || e.sync.ownerUserId !== userId) continue;
    liveCount++;
    const key = identityOf(index, e).key;
    if (!byKey.has(key)) byKey.set(key, e);
  }

  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  const edits = new Map<string, StashEntry | null>();
  for (const g of guest) {
    const key = identityOf(index, g).key;
    const mine = byKey.get(key);
    if (mine) {
      result.merged++;
      edits.set(g.entryId, null);
      const fill: Partial<StashEntry> = {};
      if (mine.amount == null && g.amount != null && g.amountUnit != null) {
        fill.amount = g.amount;
        fill.amountUnit = g.amountUnit;
      }
      if (
        mine.skeinGrams == null &&
        mine.skeinYards == null &&
        (g.skeinGrams != null || g.skeinYards != null)
      ) {
        fill.skeinGrams = g.skeinGrams ?? null;
        fill.skeinYards = g.skeinYards ?? null;
        fill.skeinWeightUnit = g.skeinWeightUnit ?? null;
        fill.skeinLengthUnit = g.skeinLengthUnit ?? null;
      }
      if (Object.keys(fill).length) {
        result.filled++;
        const next = changed(mine, now, fill);
        byKey.set(key, next);
        edits.set(mine.entryId, next);
      }
    } else if (liveCount >= STASH_LIMIT) {
      result.overLimit++;
    } else {
      result.added++;
      liveCount++;
      const next: StashEntry = {
        ...g,
        updatedAt: after(g, now),
        sync: { ownerUserId: userId, rev: null, dirty: true },
      };
      byKey.set(key, next);
      edits.set(g.entryId, next);
    }
  }
  if (!edits.size) return { all, result };
  return {
    all: all.flatMap((e) => {
      if (!edits.has(e.entryId)) return [e];
      const next = edits.get(e.entryId);
      return next ? [next] : [];
    }),
    result,
  };
}

/**
 * How many of the guest's colorways the account (`userId`) already has, so
 * adding them keeps the account's entry (see mergeGuestIntoAccount): what the
 * "Add to your account" dialog warns about.
 */
export function countGuestClashes(
  all: StashEntry[],
  userId: string,
  index: CatalogIndex<ColorwayRef>,
): number {
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  const accountKeys = new Set(
    all
      .filter((e) => !e.deleted && e.sync.ownerUserId === userId)
      .map((e) => identityOf(index, e).key),
  );
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  const counted = new Set<string>();
  for (const e of all) {
    if (e.deleted || e.sync.ownerUserId !== GUEST_OWNER) continue;
    const key = identityOf(index, e).key;
    if (accountKeys.has(key)) counted.add(key);
  }
  return counted.size;
}

/** The guest's stash at a glance, for the "Add to your account" dialog */
export type GuestStashSummary = {
  colorways: number;
  yarns: number;
  /** The first few colorways' hex, oldest first, for a strip of swatches */
  hexes: string[];
};

export class StashStorage {
  /** The signed-in account's ID, which new entries belong to */
  static syncOwner = (): string | null => account.summary?.id ?? null;

  /**
   * Whose stash shows and changes here: the signed-in account's ID,
   * GUEST_OWNER signed out, or null while it isn't known yet who's signed in
   * (back from signing in with Google), when nothing shows. Reactive.
   */
  static currentOwner = (): string | null =>
    StashStorage.syncOwner() ?? (account.pending ? null : GUEST_OWNER);

  /** Called after a change, to schedule a sync. Set by $lib/sync. */
  static onChange: (() => void) | undefined;

  static isAvailable(): boolean {
    if (!browser) return false;
    try {
      return typeof indexedDB !== 'undefined';
    } catch {
      return false;
    }
  }

  /** Every stored entry, including removed ones and other accounts' */
  static async getAll(): Promise<StashEntry[]> {
    if (!this.isAvailable()) return [];
    try {
      return (await get<StashEntry[]>(STASH_KEY)) || [];
    } catch {
      return [];
    }
  }

  /**
   * The owner's entries that aren't removed (the signed-in account's, or signed
   * out the guest's; a shared browser may hold others)
   */
  static async list(
    owner: string | null = this.currentOwner(),
  ): Promise<StashEntry[]> {
    if (owner === null) return [];
    return (await this.getAll()).filter(
      (e) => !e.deleted && e.sync.ownerUserId === owner,
    );
  }

  /** How many colorways the guest's stash on this browser holds (offered to an account on sign-in) */
  static async guestCount(): Promise<number> {
    return (await this.list(GUEST_OWNER)).length;
  }

  /** The guest's stash at a glance: how many colorways and yarns, and a few swatches */
  static async guestSummary(swatches = 10): Promise<GuestStashSummary> {
    const entries = (await this.list(GUEST_OWNER)).sort(
      (a, b) => a.addedAt - b.addedAt,
    );
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
    const yarns = new Set(entries.map((e) => `${e.brandId}|${e.yarnId}`));
    return {
      colorways: entries.length,
      yarns: yarns.size,
      hexes: entries.slice(0, swatches).map((e) => e.hex),
    };
  }

  /**
   * Replaces the stored entries with what `fn` makes of them, atomically.
   * Returns the new list; schedules a sync when `fn` says it changed something
   * to send.
   */
  static async change(
    fn: (all: StashEntry[]) => StashEntry[],
  ): Promise<StashEntry[]> {
    if (!this.isAvailable()) throw new Error('IndexedDB is not available');
    let before: StashEntry[] = [];
    let next: StashEntry[] = [];
    await update<StashEntry[]>(STASH_KEY, (all = []) => {
      before = all;
      const made = fn(all);
      // A guest's removals have no account to tell: they go at once
      next =
        made === all
          ? all
          : made.filter(
              (e) => !(e.deleted && e.sync.ownerUserId === GUEST_OWNER),
            );
      return next;
    });
    if (next !== before) this.onChange?.();
    return next;
  }

  // *****************
  // Sync (see $lib/sync). Unused unless accounts are on and someone signs in.
  // *****************

  /**
   * Takes in the account's entries from the changes feed. One changed here more
   * recently keeps its change (it uploads next); a removed one goes.
   */
  static async applyFromAccount(userId: string, records: StashRecord[]) {
    if (!records.length || !this.isAvailable()) return;
    await update<StashEntry[]>(STASH_KEY, (all = []) => {
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const byId = new Map(all.map((e) => [e.entryId, e]));
      for (const record of records) {
        const mine = byId.get(record.entryId);
        // Another account's: never a match in practice
        if (mine && mine.sync.ownerUserId !== userId) continue;
        if (mine?.sync.dirty && mine.updatedAt > record.updatedAt) {
          byId.set(record.entryId, {
            ...mine,
            sync: { ...mine.sync, rev: record.rev },
          });
          continue;
        }
        if (record.deleted) byId.delete(record.entryId);
        else byId.set(record.entryId, fromRecord(record, userId));
      }
      return [...byId.values()];
    });
  }

  /**
   * After an upload of the entry as it was at `sentUpdatedAt`: settled, or, when
   * the account kept a newer copy, that copy taken. A change made here meanwhile
   * stays to upload next.
   */
  static async settleUpload(
    userId: string,
    sentUpdatedAt: number,
    record: StashRecord,
    applied: boolean,
  ) {
    if (!this.isAvailable()) return;
    await update<StashEntry[]>(STASH_KEY, (all = []) =>
      all.flatMap((e) => {
        if (e.entryId !== record.entryId || e.sync.ownerUserId !== userId)
          return [e];
        if (e.updatedAt !== sentUpdatedAt)
          return [{ ...e, sync: { ...e.sync, rev: record.rev } }];
        if (record.deleted) return [];
        return [
          applied
            ? { ...e, sync: { ...e.sync, rev: record.rev, dirty: false } }
            : fromRecord(record, userId),
        ];
      }),
    );
  }

  /** The account refused an entry for good: it goes, unless changed here since */
  static async refuse(userId: string, entryId: string, sentUpdatedAt: number) {
    if (!this.isAvailable()) return;
    await update<StashEntry[]>(STASH_KEY, (all = []) =>
      all.filter(
        (e) =>
          !(
            e.entryId === entryId &&
            e.sync.ownerUserId === userId &&
            e.updatedAt === sentUpdatedAt
          ),
      ),
    );
  }

  /**
   * After a full resync: the account's entries it no longer has are gone, unless
   * changed here (those upload again as new)
   */
  static async forgetMissing(userId: string, onServer: Set<string>) {
    if (!this.isAvailable()) return;
    await update<StashEntry[]>(STASH_KEY, (all = []) =>
      all.flatMap((e) => {
        if (e.sync.ownerUserId !== userId || e.sync.rev === null) return [e];
        if (onServer.has(e.entryId)) return [e];
        if (!e.sync.dirty) return [];
        return [{ ...e, sync: { ...e.sync, rev: null } }];
      }),
    );
  }

  /**
   * When an account leaves this browser. Signing out: its entries go, but ones
   * not uploaded yet stay (hidden, until that account signs in again).
   * Deleting the account (`keep`): they become this browser's own, the
   * guest's (a colorway the guest's stash has already collapses into one once
   * the catalog is loaded).
   */
  static async leaveAccount(userId: string, keep: boolean) {
    if (!this.isAvailable()) return;
    await update<StashEntry[]>(STASH_KEY, (all = []) =>
      all.flatMap((e) => {
        if (e.sync.ownerUserId !== userId) return [e];
        if (!keep) return e.sync.dirty ? [e] : [];
        if (e.deleted) return [];
        return [
          { ...e, sync: { ownerUserId: GUEST_OWNER, rev: null, dirty: false } },
        ];
      }),
    );
  }

  /**
   * Adds the guest's stash on this browser to an account. Call it only once
   * the account's own entries are here (after a sync pass), since a colorway
   * both have keeps the account's entry (see mergeGuestIntoAccount).
   */
  static async addGuestToAccount(
    userId: string,
    index: CatalogIndex<ColorwayRef>,
  ): Promise<GuestMerge> {
    const result: GuestMerge = { added: 0, merged: 0, filled: 0, overLimit: 0 };
    if (!this.isAvailable()) return result;
    await this.change((all) => {
      const merge = mergeGuestIntoAccount(all, userId, index);
      Object.assign(result, merge.result);
      return merge.all;
    });
    return result;
  }
}

// *****************
// What the UI uses
// *****************

/** A colorway as the Stash lists it. */
export type StashColorway = {
  entryId: string;
  brandId: string;
  yarnId: string;
  name: string;
  /** The catalog's shade number for it, when listed */
  shade?: string;
  hex: string;
  addedAt: number;
  /** False: "No longer listed". Its name and hex are as last saved; filters and matching skip it */
  listed: boolean;
  /** The catalog's colorway, when listed (its `unavailable` is the Discontinued note) */
  colorway: Color | null;
  /** The catalog marks it discontinued */
  unavailable: boolean;
} & StashAmountInput;

export type StashYarn = {
  brandId: string;
  brandName: string;
  yarnId: string;
  yarnName: string;
  /** Newest `addedAt` among its colorways */
  addedAt: number;
  /** By name, A to Z */
  colorways: StashColorway[];
};

export type StashDone = {
  ok: true;
  /** Colorways newly in My Stash */
  added: number;
  removed: number;
  /** Asked to add but already in */
  alreadyThere: number;
  /** Asked to add but not a catalog colorway (custom yarn, or not found) */
  notCatalog: number;
  /** Not added because My Stash holds STASH_LIMIT */
  refusedForLimit: number;
  /** The entries this change made (none for an undo) */
  addedIds: string[];
};

export type StashAmountResult =
  | { ok: true; undo: () => Promise<void> }
  | { ok: false; reason: 'not-ready' | 'not-found' };

export type StashAmountsResult =
  | {
      ok: true;
      /** Entries the patch was applied to (those found, changed or not) */
      applied: number;
      undo: () => Promise<void>;
    }
  | { ok: false; reason: 'not-ready' | 'not-found' };

export type StashResult =
  | (StashDone & { undo: () => Promise<StashDone> })
  /** Not known yet who's signed in (just back from signing in): try again in a moment */
  | { ok: false; reason: 'not-ready' };

const prettyId = (id: string) =>
  id
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

const collator = new Intl.Collator('en', {
  sensitivity: 'base',
  numeric: true,
});

export type StashYarnSort = 'name' | 'recent' | 'colorways' | 'amount';

/**
 * Yarns by brand then yarn name A to Z (`name`), newest addition first
 * (`recent`), most colorways first (`colorways`), or most yarn first
 * (`amount`: by `gramsOf`, yarns with none known last). Ties go by name.
 */
export function sortStashYarns(
  yarns: StashYarn[],
  by: StashYarnSort,
  gramsOf?: (yarn: StashYarn) => number | null,
): StashYarn[] {
  const byName = (a: StashYarn, b: StashYarn) =>
    collator.compare(a.brandName, b.brandName) ||
    collator.compare(a.yarnName, b.yarnName);
  if (by === 'amount') {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: built here and read
    const grams = new Map(yarns.map((yarn) => [yarn, gramsOf?.(yarn) ?? null]));
    return [...yarns].sort(
      (a, b) => (grams.get(b) ?? -1) - (grams.get(a) ?? -1) || byName(a, b),
    );
  }
  return [...yarns].sort((a, b) =>
    by === 'recent'
      ? b.addedAt - a.addedAt
      : by === 'colorways'
        ? b.colorways.length - a.colorways.length || byName(a, b)
        : byName(a, b),
  );
}

class MyStashState {
  /** The entries read last that aren't removed, and whose they are */
  private read = $state.raw<{ owner: string; entries: StashEntry[] } | null>(
    null,
  );
  private catalog = $state.raw<CatalogIndex<Color & ColorwayRef> | null>(null);
  private loading: Promise<void> | null = null;
  /** Something has shown My Stash, so signing in or out reads it again */
  private wanted = false;

  /**
   * The current owner's entries (see StashStorage.currentOwner): none while
   * what was read is someone else's (just signed in or out, before reading
   * again) or it isn't known yet who's signed in
   */
  private get entries(): StashEntry[] {
    const read = this.read;
    return read && read.owner === StashStorage.currentOwner()
      ? read.entries
      : [];
  }

  /** Keeps `owner`'s live entries out of all those stored, as read last */
  private keep(owner: string, all: StashEntry[]) {
    this.read = {
      owner,
      entries: all.filter((e) => !e.deleted && e.sync.ownerUserId === owner),
    };
  }

  /** The current owner's entries are read (and the catalog, once load() has run). Reactive: false again on signing in or out. */
  get ready(): boolean {
    const read = this.read;
    return read !== null && read.owner === StashStorage.currentOwner();
  }

  /** Entries and the catalog are both loaded, so a colorway's missing entry means it isn't in My Stash */
  get known(): boolean {
    return this.ready && this.catalog !== null;
  }

  /** Whether someone is signed in (a guest's stash is kept in this browser only) */
  get signedIn(): boolean {
    return StashStorage.syncOwner() !== null;
  }

  /** Signed out: My Stash is this browser's own */
  get guest(): boolean {
    return StashStorage.currentOwner() === GUEST_OWNER;
  }

  /** The most colorways My Stash holds */
  readonly limit = STASH_LIMIT;

  /** Colorways in My Stash, ones no longer listed too */
  get count(): number {
    return this.entries.length;
  }

  /** Whether My Stash is full */
  get full(): boolean {
    return this.count >= STASH_LIMIT;
  }

  // Only the current owner's (see `entries`)
  private keys = $derived.by(() =>
    this.catalog ? stashKeys(this.catalog, this.entries) : new Set<string>(),
  );

  /**
   * Whether a colorway is in My Stash. A catalog colorway, or a palette color
   * from an older catalog (matched by name or hex). False until load()
   * finishes. Reactive.
   */
  has(colorway: ColorwayRef): boolean {
    const index = this.catalog;
    if (!index) return false;
    return inStash(index, this.keys, colorway);
  }

  // Each catalog colorway's entry (the first of any duplicates)
  private byKey = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: built here and read
    const map = new Map<string, StashEntry>();
    const index = this.catalog;
    if (!index) return map;
    for (const entry of this.entries) {
      const key = identityOf(index, entry).key;
      if (!map.has(key)) map.set(key, entry);
    }
    return map;
  });

  /** The live entries with these ids, in My Stash's order (those just added, say) */
  entriesById(ids: readonly string[]): StashEntry[] {
    const want = new Set(ids);
    return this.entries.filter((e) => want.has(e.entryId));
  }

  /**
   * The entry for a colorway (a catalog colorway, or a palette color from an
   * older catalog, matched like has()), or null: not in My Stash, or the
   * catalog isn't loaded yet. Reactive. Its amount fields say how much.
   */
  entryFor(colorway: ColorwayRef): StashEntry | null {
    const index = this.catalog;
    if (!index) return null;
    const key = colorwayKey(colorway);
    const direct = this.byKey.get(key);
    if (direct) return direct;
    if (index.byKey.has(key)) return null;
    const resolution = resolveEntry(index, colorway);
    return resolution.status === 'listed'
      ? (this.byKey.get(colorwayKey(resolution.colorway)) ?? null)
      : null;
  }

  /**
   * My Stash by yarn, brand then yarn A to Z (see sortStashYarns for another
   * order), each with its colorways. Resolved against the catalog, so renamed
   * colorways show their current name; ones no longer listed show as saved.
   */
  yarns = $derived.by((): StashYarn[] => {
    const index = this.catalog;
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: built here and read
    const byYarn = new Map<string, StashYarn>();
    for (const entry of this.entries) {
      const resolution = index ? resolveEntry(index, entry) : null;
      const listed = resolution?.status === 'listed' ? resolution : null;
      const base = listed?.colorway ?? entry;
      const brandId = base.brandId;
      // A not-listed entry may carry a yarn id from before a rename: group it
      // under the current one, with the yarn's other colorways
      const yarnId = listed
        ? base.yarnId
        : ((index?.legacyYarnIds ?? LEGACY_YARN_IDS)[brandId]?.[base.yarnId] ??
          base.yarnId);
      const key = `${brandId}|${yarnId}`;
      let yarn = byYarn.get(key);
      if (!yarn) {
        // The yarn's names, from any of its catalog colorways
        const fromCatalog = firstOfYarn(index, brandId, yarnId);
        yarn = {
          brandId,
          yarnId,
          brandName: fromCatalog?.brandName ?? prettyId(brandId),
          yarnName: fromCatalog?.yarnName ?? prettyId(yarnId),
          addedAt: 0,
          colorways: [],
        };
        byYarn.set(key, yarn);
      }
      yarn.addedAt = Math.max(yarn.addedAt, entry.addedAt);
      yarn.colorways.push({
        entryId: entry.entryId,
        brandId,
        yarnId,
        name: base.name,
        shade: listed?.colorway.shade,
        hex: base.hex.toLowerCase(),
        addedAt: entry.addedAt,
        listed: !!listed,
        colorway: listed?.colorway ?? null,
        unavailable: !!listed?.colorway.unavailable,
        ...amountOf(entry),
      });
    }
    const yarns = sortStashYarns([...byYarn.values()], 'name');
    for (const yarn of yarns)
      yarn.colorways.sort((a, b) =>
        collator.compare(colorwayTitle(a), colorwayTitle(b)),
      );
    return yarns;
  });

  /** One yarn's stash, or undefined when it holds none */
  yarn(brandId: string, yarnId: string): StashYarn | undefined {
    return this.yarns.find((y) => y.brandId === brandId && y.yarnId === yarnId);
  }

  /**
   * Reads this device's entries again for whoever is signed in, or the guest
   * (after a sync, another tab's change, or signing in or out) and tidies them
   */
  async refresh(): Promise<void> {
    this.wanted = true;
    const owner = StashStorage.currentOwner();
    if (owner === null) return;
    const entries = await StashStorage.list(owner);
    // Signed in or out meanwhile: that read is the next one's to do
    if (StashStorage.currentOwner() !== owner) return;
    this.read = { owner, entries };
    await this.tidy();
  }

  /**
   * Loads the catalog (a big download the first time; the finder and pickers
   * have it already) and the entries, once more after signing in or out. Safe
   * to call again and from many places.
   */
  async load(): Promise<void> {
    this.loading ??= (async () => {
      const { ensureYarnData, getAllColorways } =
        await import('#lib/data/yarns/colorways.svelte.js');
      await ensureYarnData();
      this.setCatalog(getAllColorways());
    })().catch((e) => {
      this.loading = null;
      throw e;
    });
    await this.loading;
    if (!this.ready) await this.refresh();
  }

  /** How many of the guest's colorways `userId`'s stash on this device already has (see countGuestClashes) */
  async guestClashes(userId: string): Promise<number> {
    await this.load();
    return countGuestClashes(
      await StashStorage.getAll(),
      userId,
      this.catalog!,
    );
  }

  /**
   * Adds the guest's stash on this browser to the signed-in account (see
   * StashStorage.addGuestToAccount); null when no one is signed in
   */
  async addGuestToAccount(): Promise<GuestMerge | null> {
    const owner = StashStorage.syncOwner();
    if (!owner) return null;
    await this.load();
    const result = await StashStorage.addGuestToAccount(owner, this.catalog!);
    await this.refresh();
    return result;
  }

  /** Uses this catalog to resolve entries. load() does this; tests give their own. */
  setCatalog(colorways: Color[]) {
    this.catalog = buildCatalogIndex(
      colorways.filter(isColorwayRef) as (Color & ColorwayRef)[],
    );
  }

  /** Reads the new owner's entries, if anything has shown My Stash (see the effect below) */
  ownerChanged() {
    if (this.wanted && !this.ready)
      void this.refresh().catch(() => {
        // Read again by the next load() or sync
      });
  }

  /** Forgets everything in memory (signing out). Entries on this device are handled by StashStorage.leaveAccount. */
  reset() {
    this.read = null;
  }

  /** Collapses duplicate entries, once the catalog is here to tell what's a duplicate */
  private async tidy() {
    const owner = StashStorage.currentOwner();
    const index = this.catalog;
    if (owner === null || !index || !StashStorage.isAvailable()) return;
    if (collapseDuplicates(this.entries, owner, index) === this.entries) return;
    const next = await StashStorage.change((all) =>
      collapseDuplicates(all, owner, index),
    );
    this.keep(owner, next);
  }

  /** Adds colorways (catalog colorways, or palette colors that match one) */
  add(colorways: ColorwayRef[]): Promise<StashResult> {
    return this.apply({ add: colorways });
  }

  /** Removes colorways, and any duplicate entries for them */
  remove(colorways: ColorwayRef[]): Promise<StashResult> {
    return this.apply({ remove: colorways });
  }

  /**
   * Removes entries by id, for the Stash list (which can remove one no longer
   * listed, that no colorway matches).
   */
  removeEntries(entryIds: string[]): Promise<StashResult> {
    return this.change({ removeIds: new Set(entryIds) });
  }

  /**
   * Adds and removes together (the Add Yarn dialog, on Done): one change,
   * one undo. Removing comes first, so it makes room. A colorway in both is
   * removed.
   */
  apply({
    add = [],
    remove = [],
  }: {
    add?: ColorwayRef[];
    remove?: ColorwayRef[];
  }): Promise<StashResult> {
    return this.change({ add, remove });
  }

  private async change(input: {
    add?: ColorwayRef[];
    remove?: ColorwayRef[];
    removeIds?: Set<string>;
  }): Promise<StashResult> {
    const owner = StashStorage.currentOwner();
    if (owner === null) return { ok: false, reason: 'not-ready' };
    if (!this.catalog) await this.load();
    const index = this.catalog!;
    const now = Date.now();

    // What each ref stands for in the catalog
    const toKey = (ref: ColorwayRef) => {
      const resolution = resolveEntry(index, ref);
      return resolution.status === 'listed'
        ? colorwayKey(resolution.colorway)
        : null;
    };
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
    const removeKeys = new Set<string>();
    for (const ref of input.remove ?? []) {
      const key = toKey(ref);
      if (key) removeKeys.add(key);
    }
    let notCatalog = 0;
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
    const toAdd = new Map<string, Color & ColorwayRef>();
    for (const ref of input.add ?? []) {
      const resolution = resolveEntry(index, ref);
      if (resolution.status !== 'listed') notCatalog++;
      else {
        const key = colorwayKey(resolution.colorway);
        if (!removeKeys.has(key)) toAdd.set(key, resolution.colorway);
      }
    }

    const done: StashDone = {
      ok: true,
      added: 0,
      removed: 0,
      alreadyThere: 0,
      notCatalog,
      refusedForLimit: 0,
      addedIds: [],
    };
    const removedEntries: StashEntry[] = [];
    const addedIds: string[] = [];

    const next = await StashStorage.change((all) => {
      let live = all.filter((e) => !e.deleted && e.sync.ownerUserId === owner);
      // Everything below reads `live`, so a retry starts clean
      done.added = done.removed = done.alreadyThere = done.refusedForLimit = 0;
      removedEntries.length = 0;
      addedIds.length = 0;

      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const gone = new Map<string, StashEntry>();
      for (const e of live) {
        if (
          input.removeIds?.has(e.entryId) ||
          removeKeys.has(identityOf(index, e).key)
        )
          gone.set(e.entryId, changed(e, now, { deleted: true }));
      }
      removedEntries.push(...live.filter((e) => gone.has(e.entryId)));
      done.removed = removedEntries.length;
      live = live.filter((e) => !gone.has(e.entryId));

      const have = new Set(live.map((e) => identityOf(index, e).key));
      const created: StashEntry[] = [];
      for (const [key, colorway] of toAdd) {
        if (have.has(key)) done.alreadyThere++;
        else if (live.length + created.length >= STASH_LIMIT)
          done.refusedForLimit++;
        else {
          created.push({
            entryId: newId(),
            brandId: colorway.brandId,
            yarnId: colorway.yarnId,
            hex: colorway.hex.toLowerCase(),
            // With its number, where names had it: an app from before shade
            // numbers finds it by that, and it's the only one of its name
            name: colorway.oldName ?? colorway.name,
            addedAt: now,
            updatedAt: now,
            sync: {
              ownerUserId: owner,
              rev: null,
              dirty: owner !== GUEST_OWNER,
            },
          });
        }
      }
      done.added = created.length;
      addedIds.push(...created.map((e) => e.entryId));

      if (!gone.size && !created.length) return all;
      return [...all.map((e) => gone.get(e.entryId) ?? e), ...created];
    });
    this.keep(owner, next);

    const undo = () => this.undoChange(owner, addedIds, removedEntries);
    return { ...done, addedIds: [...addedIds], undo };
  }

  /**
   * Sets how much of one colorway there is (the amount editor's Save): one
   * change however many fields, so one upload. No amount (or no unit) clears the
   * amount and its unit; a skein size and its units are kept whatever the amount. Nothing is
   * written when nothing differs. `undo` puts the previous values back.
   */
  async setAmount(
    entryId: string,
    input: StashAmountInput,
  ): Promise<StashAmountResult> {
    const owner = StashStorage.currentOwner();
    if (owner === null) return { ok: false, reason: 'not-ready' };
    const wanted = tidyAmount(input);
    const seen: { before: StashAmountInput | null } = { before: null };
    const next = await StashStorage.change((all) => {
      seen.before = null;
      const mine = all.find(
        (e) =>
          e.entryId === entryId && !e.deleted && e.sync.ownerUserId === owner,
      );
      if (!mine) return all;
      const was = amountOf(mine);
      seen.before = was;
      if (AMOUNT_KEYS.every((key) => was[key] === wanted[key])) return all;
      return all.map((e) => (e === mine ? changed(e, Date.now(), wanted) : e));
    });
    const previous = seen.before;
    if (!previous) return { ok: false, reason: 'not-found' };
    this.keep(owner, next);
    return {
      ok: true,
      undo: async () => {
        // After signing out (or into another account) it does nothing, like
        // undoing an add or remove
        if (StashStorage.currentOwner() !== owner) return;
        await this.setAmount(entryId, previous);
      },
    };
  }

  /**
   * Sets amount fields on several entries in one change, so one upload batch
   * and one Undo. `patch` has only the fields to apply; the others stay as each
   * entry has them (so a skein size alone leaves the amounts). `undo` puts back
   * every changed entry's previous values.
   */
  async setAmounts(
    entryIds: string[],
    patch: StashAmountPatch,
  ): Promise<StashAmountsResult> {
    const owner = StashStorage.currentOwner();
    if (owner === null) return { ok: false, reason: 'not-ready' };
    const ids = new Set(entryIds);
    const tally = { found: 0 };
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
    const previous = new Map<string, StashAmountInput>();
    const next = await StashStorage.change((all) => {
      // Everything below reads `all`, so a retry starts clean
      tally.found = 0;
      previous.clear();
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const edits = new Map<string, StashEntry>();
      const now = Date.now();
      for (const e of all) {
        if (!ids.has(e.entryId) || e.deleted || e.sync.ownerUserId !== owner)
          continue;
        tally.found++;
        const was = amountOf(e);
        const wanted = tidyAmount({ ...was, ...patch } as StashAmountInput);
        if (AMOUNT_KEYS.every((key) => was[key] === wanted[key])) continue;
        previous.set(e.entryId, was);
        edits.set(e.entryId, changed(e, now, wanted));
      }
      return edits.size ? all.map((e) => edits.get(e.entryId) ?? e) : all;
    });
    if (!tally.found) return { ok: false, reason: 'not-found' };
    this.keep(owner, next);
    return {
      ok: true,
      applied: tally.found,
      undo: async () => {
        // Like undoing an add or remove: nothing after signing out or into another account
        if (StashStorage.currentOwner() !== owner || !previous.size) return;
        const back = await StashStorage.change((all) => {
          const now = Date.now();
          return all.map((e) => {
            const was = previous.get(e.entryId);
            return was && !e.deleted && e.sync.ownerUserId === owner
              ? changed(e, now, was)
              : e;
          });
        });
        this.keep(owner, back);
      },
    };
  }

  /** Takes back a change: removes what it added, brings back what it removed */
  private async undoChange(
    owner: string,
    addedIds: string[],
    removed: StashEntry[],
  ): Promise<StashDone> {
    const index = this.catalog!;
    const now = Date.now();
    const done: StashDone = {
      ok: true,
      added: 0,
      removed: 0,
      alreadyThere: 0,
      notCatalog: 0,
      refusedForLimit: 0,
      addedIds: [],
    };
    // An Undo tapped after signing out (or into another account) would write
    // the old account's entries back and show them, so it does nothing then
    if (StashStorage.currentOwner() !== owner) return done;
    const next = await StashStorage.change((all) => {
      done.added = done.removed = done.alreadyThere = done.refusedForLimit = 0;
      const drop = new Set(addedIds);
      let live = all.filter((e) => !e.deleted && e.sync.ownerUserId === owner);
      const dropped = live.filter((e) => drop.has(e.entryId));
      done.removed = dropped.length;
      live = live.filter((e) => !drop.has(e.entryId));

      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const have = new Set(live.map((e) => identityOf(index, e).key));
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const revived = new Map<string, StashEntry>();
      for (const old of removed) {
        const key = identityOf(index, old).key;
        if (have.has(key)) done.alreadyThere++;
        else if (live.length + revived.size >= STASH_LIMIT)
          done.refusedForLimit++;
        else {
          have.add(key);
          // Its record while the account hasn't confirmed the removal, else as it was
          const { deleted: _, ...rest } =
            all.find((e) => e.entryId === old.entryId) ?? old;
          revived.set(old.entryId, changed(rest, now));
        }
      }
      done.added = revived.size;
      if (!dropped.length && !revived.size) return all;
      const kept = all.map((e) => {
        if (drop.has(e.entryId) && !e.deleted)
          return changed(e, now, { deleted: true });
        const back = revived.get(e.entryId);
        revived.delete(e.entryId);
        return back ?? e;
      });
      // Entries already dropped after the account confirmed their removal
      return [...kept, ...revived.values()];
    });
    this.keep(owner, next);
    return done;
  }
}

/** The first catalog colorway of a yarn, for its brand and yarn names */
function firstOfYarn(
  index: CatalogIndex<Color & ColorwayRef> | null,
  brandId: string,
  yarnId: string,
) {
  return index?.yarns.get(`${brandId}|${yarnId}`)?.colorways[0] ?? null;
}

/** My Stash for the UI. Call load() before showing it; `has()` and `yarns` update as it changes. */
export const myStash = new MyStashState();

// Signing in or out: once anything has shown My Stash, the new owner's (the
// account's, or the guest's) is read in its place
if (browser)
  $effect.root(() => {
    $effect(() => {
      if (StashStorage.currentOwner() !== null)
        untrack(() => myStash.ownerChanged());
    });
  });
