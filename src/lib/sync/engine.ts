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

// One sync pass for one account, independent of IndexedDB and fetch so it can be
// unit-tested against a fake server. The rules:
//
// - Each project carries the server revision it was last synced at. A save based
//   on an older revision is rejected (409) instead of overwriting.
// - Never lose data: when both sides changed, the server copy keeps the project
//   and the device's copy becomes a new project, "… (copy from this device, …)".
// - An edit beats a deletion from another device.
// - Palettes ride the same changes feed; the newest change to one wins.
// - So do preferences; the newest change to each one wins.
// - And My Stash: one entry per colorway, the newest change to each wins.

import type { SavedPalette } from '#lib/storage/palettes.svelte.js';
import type { StashEntry } from '#lib/storage/stash.svelte.js';
import type { StoredProject } from '#lib/storage/projects.svelte.js';
import type {
  ChangesResponse,
  PaletteRecord,
  PaletteUpload,
  PaletteUploadResult,
  ProjectMeta,
  StashInput,
  StashRecord,
  StashUploadResult,
  SyncErrorCode,
} from './protocol';
import { MAX_STASH_PER_UPLOAD, PALETTES_PER_REQUEST } from './protocol';
import type { PreferencesRecord, PreferencesUpload } from './preferences';
import type { Seen } from './seen';

/** Sync bookkeeping kept with each saved project on this device. */
export type ProjectSyncState = {
  /** The account the project belongs to */
  ownerUserId: string;
  /** The server revision this copy matches; null if it was never uploaded */
  rev: number | null;
  /** Changed on this device since it was last uploaded */
  dirty: boolean;
  /** When it was last edited on this device (ms) */
  updatedAt: number;
  lastSyncedAt: number | null;
  /** Why the last upload failed, for errors that retrying won't fix */
  error: SyncErrorCode | null;
  /** The fingerprint of the content at `rev`, so saving it unchanged doesn't
   * upload it again */
  contentHash?: string;
};

export type LocalItem = { id: string; sync?: ProjectSyncState };

/** Per account, per device. */
export type AccountSyncState = {
  /** The last server revision seen */
  since: number;
  /** Deletions made on this device that the server hasn't confirmed */
  pendingDeletes: { id: string; baseRev: number }[];
  /** Projects deleted for good here before their deletion reached the server:
   * once it has, their copy in the account's Trash goes too */
  pendingPurges?: string[];
  /** Whether this device already asked to add its other projects to the account */
  importAsked?: boolean;
  /**
   * Whether this device has read My Stash from the start of the feed. Builds from
   * before My Stash moved past its entries without keeping them, so the first
   * pass with it reads everything once.
   */
  stashSynced?: boolean;
};

export { restoredSyncState, unchangedSince, type Seen } from './seen';

export interface LocalStore {
  list(): Promise<LocalItem[]>;
  read(id: string): Promise<StoredProject | null>;
  /**
   * Writes a project as given, never marking it changed, if it's still as
   * `seen`. Returns whether it wrote. Checking and writing must be atomic.
   */
  put(
    id: string,
    project: StoredProject,
    sync: ProjectSyncState,
    seen: Seen,
  ): Promise<boolean>;
  /** Updates a project's sync state from its current one, if it still exists */
  updateSync(
    id: string,
    update: (current: ProjectSyncState | undefined) => ProjectSyncState,
  ): Promise<void>;
  /** Removes a project from this device only, if it's still as `seen` */
  remove(id: string, seen: Seen): Promise<boolean>;
  accountState(userId: string): Promise<AccountSyncState>;
  /**
   * Changes the account's state from its current one and returns it. Must be
   * atomic: a project can be deleted here while a pass runs, and writing back
   * the state the pass started with would lose that deletion.
   */
  updateAccountState(
    userId: string,
    change: (current: AccountSyncState) => AccountSyncState,
  ): Promise<AccountSyncState>;
}

/** The synced preferences on this device, for the sync pass (see preferences-sync). */
export interface PreferencesLocal {
  /** Takes in the account's newer preferences; marks the matching ones synced */
  apply(userId: string, record: PreferencesRecord): Promise<void> | void;
  /** Preferences changed here since the account last had them, or null */
  pending(userId: string): PreferencesUpload | null;
}

/** The palettes on this device, for the sync pass (see PaletteStorage). */
export interface PaletteLocal {
  list(): Promise<SavedPalette[]>;
  apply(userId: string, records: PaletteRecord[]): Promise<void>;
  settle(
    userId: string,
    sentUpdatedAt: number,
    record: PaletteRecord,
    applied: boolean,
  ): Promise<void>;
  forgetMissing(userId: string, onServer: Set<string>): Promise<void>;
}

/** My Stash on this device, for the sync pass (see StashStorage). */
export interface StashLocal {
  list(): Promise<StashEntry[]>;
  /** Takes in the account's entries; a newer change made here is kept to upload */
  apply(userId: string, records: StashRecord[]): Promise<void>;
  /**
   * After an upload of the entry as it was at `sentUpdatedAt`: settled, or, when
   * the account kept a newer copy, that copy taken
   */
  settle(
    userId: string,
    sentUpdatedAt: number,
    record: StashRecord,
    applied: boolean,
  ): Promise<void>;
  /** The account refused the entry for good (over the limit, or invalid): it goes */
  refuse(
    userId: string,
    entryId: string,
    sentUpdatedAt: number,
    code: 'STASH_LIMIT' | 'INVALID_REQUEST',
  ): Promise<void>;
  /** After a full resync: entries the account no longer has */
  forgetMissing(userId: string, onServer: Set<string>): Promise<void>;
}

export type Upload = {
  baseRev: number | null;
  json: string;
  title: string;
  clientUpdatedAt: number;
  /** projectFingerprint() of the project */
  contentHash: string;
};

export type SaveOutcome =
  { ok: true; meta: ProjectMeta } | { ok: false; current: ProjectMeta | null };

export type DeleteOutcome = { ok: true } | { ok: false; current: ProjectMeta };

export interface SyncServer {
  changes(since: number): Promise<ChangesResponse>;
  /** The project's JSON and revision, or null if it's gone */
  download(id: string): Promise<{ rev: number; json: string } | null>;
  upload(id: string, upload: Upload): Promise<SaveOutcome>;
  /** Deleting a project that's already gone counts as done */
  remove(id: string, baseRev: number): Promise<DeleteOutcome>;
  /** Deletes a project's copy in the account's Trash for good */
  purgeTrashed?(id: string): Promise<void>;
  uploadPalettes?(palettes: PaletteUpload[]): Promise<PaletteUploadResult[]>;
  uploadPreferences?(
    preferences: PreferencesUpload,
  ): Promise<PreferencesRecord>;
  uploadStash?(entries: StashInput[]): Promise<StashUploadResult[]>;
}

/** A failed request. Anything but the codes below stops the whole pass. */
export class SyncHttpError extends Error {
  constructor(
    public status: number,
    public code: SyncErrorCode | undefined,
    message: string,
  ) {
    super(message);
  }
}

/** Errors that belong to one project; the pass carries on with the rest. */
const PROJECT_ERRORS: SyncErrorCode[] = [
  'QUOTA_EXCEEDED',
  'PROJECT_TOO_LARGE',
  'INVALID_REQUEST',
];

/**
 * What makes two copies of a project the same: everything but the site its link
 * points at and the "saved at" label, which differ between devices.
 */
export function projectFingerprintText(project: StoredProject) {
  let href = project.href;
  try {
    const url = new URL(project.href);
    href = url.pathname + url.search + url.hash;
  } catch {
    // Keep it as it is
  }
  return JSON.stringify({ ...project, href, date: undefined });
}

export type SyncOptions = {
  /** SHA-256 in hex */
  sha256: (text: string) => Promise<string>;
  /** This site's origin: saved links point at the site they were saved on */
  origin: string;
  now?: () => number;
  /** A new ID for a conflict copy */
  newId?: () => string;
  /** Palettes to sync too */
  palettes?: PaletteLocal;
  /** Preferences to sync too */
  preferences?: PreferencesLocal;
  /** My Stash to sync too */
  stash?: StashLocal;
  /** False to only send what changed here. Uploads are checked against the
   * server's revision anyway, so a pass made for them needn't ask what changed
   * there first. A device that never pulled, or has deletions waiting, still
   * pulls. */
  pull?: boolean;
};

export type SyncReport = {
  uploaded: string[];
  downloaded: string[];
  removed: string[];
  /** IDs of the device copies made when both sides changed */
  copies: string[];
  failed: { id: string; code: SyncErrorCode }[];
  /** Palette IDs that failed to upload; they try again next time */
  palettesFailed?: string[];
  /** Preferences failed to upload; they try again next time */
  preferencesFailed?: boolean;
  /** My Stash entry IDs that failed to upload; they try again next time */
  stashFailed?: string[];
  /** My Stash entries the account refused for good because it holds the most it can */
  stashOverLimit?: number;
};

/** A saved project's link, moved to this origin and this project ID. */
export function rehomeHref(href: string, origin: string, id: string) {
  try {
    const url = new URL(href);
    const rehomed = new URL(url.pathname + url.search + url.hash, origin);
    rehomed.searchParams.set('project', id);
    return rehomed.href;
  } catch {
    return new URL(`/?project=${encodeURIComponent(id)}`, origin).href;
  }
}

const copyDateLabel = (time: number) =>
  new Date(time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

export async function syncAccount(
  userId: string,
  local: LocalStore,
  server: SyncServer,
  options: SyncOptions,
): Promise<SyncReport> {
  const now = options.now ?? Date.now;
  const report: SyncReport = {
    uploaded: [],
    downloaded: [],
    removed: [],
    copies: [],
    failed: [],
    palettesFailed: [],
    stashFailed: [],
    stashOverLimit: 0,
  };
  const palettes = server.uploadPalettes ? options.palettes : undefined;
  const stash = server.uploadStash ? options.stash : undefined;
  const preferences = server.uploadPreferences
    ? options.preferences
    : undefined;

  let state = await local.accountState(userId);
  const updateState = async (
    change: (current: AccountSyncState) => AccountSyncState,
  ) => {
    state = await local.updateAccountState(userId, change);
  };

  const owned = async () =>
    new Map(
      (await local.list())
        .filter((item) => item.sync?.ownerUserId === userId)
        .map((item) => [item.id, item.sync!] as const),
    );

  /** An ID no project on this device has yet */
  const newId = async () => {
    const make = options.newId ?? (() => String(now()));
    let id = make();
    for (let n = 1; await local.read(id); n++) id = `${make()}-${n}`;
    return id;
  };

  /** `editedAt`: when the server's copy was last edited, if it's taking over */
  const syncedState = (
    rev: number,
    base?: ProjectSyncState,
    editedAt?: number,
    contentHash?: string,
  ): ProjectSyncState => ({
    ownerUserId: userId,
    rev,
    dirty: false,
    updatedAt: editedAt ?? base?.updatedAt ?? now(),
    lastSyncedAt: now(),
    error: null,
    ...(contentHash && { contentHash }),
  });

  const fingerprint = (project: StoredProject) =>
    options.sha256(projectFingerprintText(project));

  async function localHash(id: string) {
    const project = await local.read(id);
    return project ? fingerprint(project) : null;
  }

  /**
   * Marks a project synced at `rev`, unless it was saved again since `seen`:
   * then it stays changed, now based on `rev`.
   */
  const settle = (
    id: string,
    rev: number,
    seen: ProjectSyncState,
    contentHash?: string,
  ) =>
    local.updateSync(id, (s) =>
      s && s.updatedAt !== seen.updatedAt
        ? { ...s, rev, error: null }
        : syncedState(rev, s, undefined, contentHash),
    );

  /**
   * Replaces the device copy with the server's, unless it changed since `seen`.
   * 'gone' if the server no longer has it.
   */
  async function download(id: string, seen: Seen, editedAt?: number) {
    const data = await server.download(id);
    if (!data) return 'gone';
    const project = JSON.parse(data.json) as StoredProject;
    project.href = rehomeHref(project.href, options.origin, id);
    const base = seen === 'absent' ? undefined : seen;
    const synced = syncedState(
      data.rev,
      base,
      editedAt,
      await fingerprint(project),
    );
    if (await local.put(id, project, synced, seen)) report.downloaded.push(id);
    return 'done';
  }

  /** Both sides changed: keep the device's version as a new project, take the server's. */
  async function keepBoth(
    id: string,
    seen: ProjectSyncState,
    editedAt?: number,
  ): Promise<string | null> {
    const mine = await local.read(id);
    let copyId: string | null = null;
    if (mine) {
      copyId = await newId();
      // The copy's label says what it is: on the name, when it has one
      const suffix = `(copy from this device, ${copyDateLabel(now())})`;
      const title = mine.title?.trim() || 'Untitled project';
      const wrote = await local.put(
        copyId,
        {
          ...mine,
          ...(mine.name
            ? { name: `${mine.name} ${suffix}` }
            : { title: `${title} ${suffix}` }),
          href: rehomeHref(mine.href, options.origin, copyId),
        },
        {
          ownerUserId: userId,
          rev: null,
          dirty: true,
          updatedAt: now(),
          lastSyncedAt: null,
          error: null,
        },
        'absent',
      );
      if (wrote) report.copies.push(copyId);
      else copyId = null;
    }
    // Saved again meanwhile: nothing is replaced, and the next pass looks again
    if ((await download(id, seen, editedAt)) === 'gone')
      await local.remove(id, seen);
    return copyId;
  }

  // 1. Deletions made here. A 409 means it was edited elsewhere: the edit wins,
  //    and the pull below brings it back.
  for (const pending of [...state.pendingDeletes]) {
    await server.remove(pending.id, pending.baseRev);
    await updateState((s) => ({
      ...s,
      pendingDeletes: s.pendingDeletes.filter(
        (p) => p.id !== pending.id || p.baseRev !== pending.baseRev,
      ),
    }));
  }
  // Deleted for good while the deletion was waiting: now it's in the account's
  // Trash, so empty it from there
  for (const id of [...(state.pendingPurges ?? [])]) {
    if (state.pendingDeletes.some((p) => p.id === id)) continue;
    await server.purgeTrashed?.(id);
    await updateState((s) => ({
      ...s,
      pendingPurges: (s.pendingPurges ?? []).filter((p) => p !== id),
    }));
  }

  // 2. Pull what changed on the server
  const pull =
    options.pull !== false ||
    state.since === 0 ||
    state.pendingDeletes.length > 0;
  // The first pass with My Stash reads the whole feed (see stashSynced)
  const readAll = pull && !!stash && !state.stashSynced && state.since > 0;
  let fullResync = readAll;
  const seenOnServer = new Set<string>();
  const palettesOnServer = new Set<string>();
  const stashOnServer = new Set<string>();
  let since = readAll ? 0 : state.since;
  while (pull) {
    const page = await server.changes(since);
    if (page.fullResyncRequired) {
      fullResync = true;
      since = 0;
      continue;
    }

    const mine = await owned();
    for (const meta of page.changes) {
      seenOnServer.add(meta.id);
      const sync = mine.get(meta.id);
      if (sync?.rev === meta.rev) continue;

      if (meta.deleted) {
        if (!sync) continue;
        if (sync.dirty) {
          // Edited here after it was deleted elsewhere: upload over the deletion
          await local.updateSync(meta.id, (s) => ({
            ...(s ?? sync),
            rev: meta.rev,
          }));
        } else if (await local.remove(meta.id, sync)) {
          report.removed.push(meta.id);
        }
        continue;
      }

      if (sync?.dirty) {
        const hash = await localHash(meta.id);
        if (hash && hash === meta.contentHash)
          await settle(meta.id, meta.rev, sync, hash);
        else await keepBoth(meta.id, sync, meta.clientUpdatedAt);
        continue;
      }

      // Not here, or unchanged here: take the server's. A project of this
      // browser only (no account) with the same ID is left alone.
      if (sync || !(await local.read(meta.id)))
        await download(meta.id, sync ?? 'absent', meta.clientUpdatedAt);
    }

    // Before the page is marked seen, so a pass that stops here misses nothing
    if (palettes && page.palettes?.length) {
      for (const record of page.palettes) palettesOnServer.add(record.id);
      await palettes.apply(userId, page.palettes);
    }
    if (stash && page.stash?.length) {
      for (const record of page.stash) stashOnServer.add(record.entryId);
      await stash.apply(userId, page.stash);
    }
    if (preferences && page.preferences)
      await preferences.apply(userId, page.preferences);

    since = page.nextSince;
    await updateState((s) => ({ ...s, since }));
    if (!page.hasMore) break;
  }

  // A device that missed purged deletion records compares its whole list
  if (fullResync)
    for (const [id, sync] of await owned()) {
      if (sync.rev === null || seenOnServer.has(id)) continue;
      if (sync.dirty)
        await local.updateSync(id, (s) => ({ ...(s ?? sync), rev: null }));
      else if (await local.remove(id, sync)) report.removed.push(id);
    }
  if (fullResync) await palettes?.forgetMissing(userId, palettesOnServer);
  if (fullResync) await stash?.forgetMissing(userId, stashOnServer);
  if (pull && stash && !state.stashSynced)
    await updateState((s) => ({ ...s, stashSynced: true }));

  // 3. Push what changed here, including copies made along the way
  const queue = [...(await owned()).keys()];
  while (queue.length) {
    const id = queue.shift()!;
    const sync = (await owned()).get(id);
    if (!sync?.dirty) continue;
    const project = await local.read(id);
    if (!project) continue;

    const contentHash = await fingerprint(project);
    // Saved again without a change since its last upload
    if (sync.rev !== null && sync.contentHash === contentHash) {
      await settle(id, sync.rev, sync, contentHash);
      continue;
    }
    const attempt = (baseRev: number | null) =>
      server.upload(id, {
        baseRev,
        json: JSON.stringify(project),
        // What the account lists it as: its name, or its locations
        title: project.name || project.title || '',
        clientUpdatedAt: sync.updatedAt,
        contentHash,
      });

    let outcome: SaveOutcome;
    try {
      outcome = await attempt(sync.rev);
      // Deleted elsewhere meanwhile: this edit wins
      if (!outcome.ok && outcome.current?.deleted)
        outcome = await attempt(outcome.current.rev);
    } catch (e) {
      if (
        e instanceof SyncHttpError &&
        e.code &&
        PROJECT_ERRORS.includes(e.code)
      ) {
        await local.updateSync(id, (s) => ({ ...(s ?? sync), error: e.code! }));
        report.failed.push({ id, code: e.code });
        continue;
      }
      throw e;
    }

    if (outcome.ok) {
      // Saved again while uploading: stays changed, now based on the new revision
      await settle(id, outcome.meta.rev, sync, contentHash);
      report.uploaded.push(id);
      continue;
    }

    // Another device saved first
    const current = outcome.current;
    if (current && current.contentHash === contentHash)
      await settle(id, current.rev, sync, contentHash);
    else {
      const copyId = await keepBoth(id, sync, current?.clientUpdatedAt);
      if (copyId) queue.push(copyId);
    }
  }

  // 4. Palettes changed here, together. One that fails doesn't stop the
  //    others; it tries again on the next pass.
  if (palettes) {
    const changed = (await palettes.list()).filter(
      (p) => p.sync?.ownerUserId === userId && p.sync.dirty,
    );
    for (let i = 0; i < changed.length; i += PALETTES_PER_REQUEST) {
      const batch = changed.slice(i, i + PALETTES_PER_REQUEST);
      let results: PaletteUploadResult[];
      try {
        results = await server.uploadPalettes!(
          batch.map((p) => ({
            id: p.id,
            name: p.name,
            code: p.code,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            deletedAt: p.deletedAt ?? null,
            purged: p.purged === true,
          })),
        );
      } catch (e) {
        if (e instanceof SyncHttpError && (e.status === 0 || e.status === 401))
          throw e;
        report.palettesFailed!.push(...batch.map((p) => p.id));
        continue;
      }
      const sent = new Map(batch.map((p) => [p.id, p.updatedAt]));
      for (const result of results) {
        const sentUpdatedAt = sent.get(result.id);
        if (sentUpdatedAt === undefined) continue;
        if ('error' in result) report.palettesFailed!.push(result.id);
        else
          await palettes.settle(
            userId,
            sentUpdatedAt,
            result.palette,
            result.applied,
          );
      }
    }
  }

  // 5. My Stash entries changed here, in requests of up to MAX_STASH_PER_UPLOAD
  //    (a request takes a few queries however many). A failed request tries again
  //    next pass.
  if (stash) {
    const changed = (await stash.list()).filter(
      (e) => e.sync.ownerUserId === userId && e.sync.dirty,
    );
    for (let i = 0; i < changed.length; i += MAX_STASH_PER_UPLOAD) {
      const batch = changed.slice(i, i + MAX_STASH_PER_UPLOAD);
      let results: StashUploadResult[];
      try {
        results = await server.uploadStash!(
          batch.map((e) => ({
            entryId: e.entryId,
            brandId: e.brandId,
            yarnId: e.yarnId,
            hex: e.hex,
            name: e.name,
            addedAt: e.addedAt,
            updatedAt: e.updatedAt,
            deleted: e.deleted === true,
            // Left out (not null) when this copy never had them, so the
            // account's amounts stay; an explicit null clears them
            amount: e.amount,
            amountUnit: e.amountUnit,
            skeinGrams: e.skeinGrams,
            skeinYards: e.skeinYards,
            skeinWeightUnit: e.skeinWeightUnit,
            skeinLengthUnit: e.skeinLengthUnit,
          })),
        );
      } catch (e) {
        if (e instanceof SyncHttpError && (e.status === 0 || e.status === 401))
          throw e;
        report.stashFailed!.push(...batch.map((e) => e.entryId));
        continue;
      }
      const sent = new Map(batch.map((e) => [e.entryId, e.updatedAt]));
      for (const result of results) {
        const sentUpdatedAt = sent.get(result.entryId);
        if (sentUpdatedAt === undefined) continue;
        if ('error' in result) {
          await stash.refuse(
            userId,
            result.entryId,
            sentUpdatedAt,
            result.error,
          );
          if (result.error === 'STASH_LIMIT') report.stashOverLimit!++;
          else report.stashFailed!.push(result.entryId);
        } else
          await stash.settle(
            userId,
            sentUpdatedAt,
            result.entry,
            result.applied,
          );
      }
    }
  }

  // 6. Preferences changed here, all in one request
  const changedPreferences = preferences?.pending(userId);
  if (preferences && changedPreferences) {
    try {
      await preferences.apply(
        userId,
        await server.uploadPreferences!(changedPreferences),
      );
    } catch (e) {
      if (e instanceof SyncHttpError && (e.status === 0 || e.status === 401))
        throw e;
      report.preferencesFailed = true;
    }
  }

  return report;
}
