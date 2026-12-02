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

// What the browser and the /api/sync routes agree on.
//
//   GET    /api/sync/changes?since=N&limit=100  ChangesResponse
//   GET    /api/sync/projects/{id}               gzipped project JSON; ETag = revision
//   PUT    /api/sync/projects/{id}               gzipped project JSON + SYNC_HEADERS → { meta }
//   DELETE /api/sync/projects/{id}?baseRev=N     { meta }
//   GET    /api/sync/trash                       { projects: TrashedProjectMeta[] }
//   DELETE /api/sync/trash                       deletes everything in it for good
//   GET    /api/sync/trash/{id}                  a trashed project's gzipped JSON
//   DELETE /api/sync/trash/{id}                  deletes one for good
//   PUT    /api/sync/palettes                    { palettes: PaletteUpload[] } → { results }
//   PUT    /api/sync/preferences                 { preferences: PreferencesUpload } → { preferences: PreferencesRecord }
//   PUT    /api/sync/stash                       { entries: StashUpload[] } → { results, liveCount }
//
// A save or delete based on an outdated revision gets 409 { code: 'CONFLICT', current }.
// A deleted project stays in the Trash (with its data) for TRASH_DAYS; restoring
// one is an ordinary save over the deletion. Palettes, preferences and My Stash
// travel in the changes feed.

import type { PreferencesRecord } from './preferences';

export const SYNC_API = '/api/sync';

export const SYNC_HEADERS = {
  /** The revision the save is based on; absent to create the project */
  baseRev: 'x-sync-base-rev',
  /** When the device last edited the project, in milliseconds */
  clientUpdatedAt: 'x-sync-client-updated-at',
  schemaVersion: 'x-sync-schema-version',
  /** Percent-encoded, since titles are place names in any language */
  title: 'x-sync-title',
  /** SHA-256 (hex) of the project's content, ignoring its site and save time (projectFingerprintText) */
  contentHash: 'x-sync-content-hash',
  /** On a project download: its revision */
  rev: 'x-sync-rev',
} as const;

/** The shape of a synced project's JSON. Raise it when that shape changes. */
export const SYNC_SCHEMA_VERSION = 1;

export type ProjectMeta = {
  id: string;
  rev: number;
  deleted: boolean;
  title: string;
  sizeBytes: number;
  schemaVersion: number;
  clientUpdatedAt: number;
  serverUpdatedAt: number;
  contentHash: string | null;
};

/** A saved palette as the account keeps it. Newest `updatedAt` wins. */
export type PaletteRecord = {
  id: string;
  rev: number;
  name: string;
  /** Empty once purged */
  code: string;
  createdAt: number;
  updatedAt: number;
  /** In the Trash since then */
  deletedAt: number | null;
  /** Deleted for good: nothing brings it back */
  purged: boolean;
};

export type PaletteInput = Omit<PaletteRecord, 'id' | 'rev'>;

/** Palettes go up together, up to MAX_PALETTES_PER_UPLOAD a request */
export type PaletteUpload = PaletteInput & { id: string };
export const MAX_PALETTES_PER_UPLOAD = 100;
/**
 * How many this app sends at once: each takes up to five database queries, and
 * a request may run only 50 on the free plan
 */
export const PALETTES_PER_REQUEST = 8;

/** Per palette: the account's copy afterwards, or why it couldn't be saved */
export type PaletteUploadResult =
  | { id: string; palette: PaletteRecord; applied: boolean }
  | { id: string; error: SyncErrorCode };

/**
 * One colorway in My Stash as the account keeps it. `brandId`, `yarnId`, `hex`
 * and `name` are as saved, never rewritten; devices match them to the catalog on
 * every read (see $lib/stash/resolve).
 * The newest `updatedAt` wins; `deleted` is a record so other devices remove it.
 */
export type StashRecord = {
  /** Made on the device (a UUID), so a rename or re-sample updates it in place */
  entryId: string;
  rev: number;
  brandId: string;
  yarnId: string;
  /** Lowercase #rrggbb */
  hex: string;
  name: string;
  addedAt: number;
  updatedAt: number;
  deleted: boolean;
  /**
   * How much the account has, as typed (migration 0020). The server always sends
   * these (null when not entered); older servers omit them. On a save, a field
   * that is absent leaves the account's value as it is, and an explicit null
   * clears it (older apps omit them, so this must never wipe a value).
   */
  amount?: number | null;
  amountUnit?: StashAmountUnit | null;
  /** One skein's weight and length, for amounts in skeins; null: the catalog's default */
  skeinGrams?: number | null;
  skeinYards?: number | null;
  /** The units the skein size was typed in, to show it back (migration 0021); same absent/null rule */
  skeinWeightUnit?: StashSkeinWeightUnit | null;
  skeinLengthUnit?: StashSkeinLengthUnit | null;
};

export const STASH_SKEIN_WEIGHT_UNITS = ['g', 'oz'] as const;
export type StashSkeinWeightUnit = (typeof STASH_SKEIN_WEIGHT_UNITS)[number];
export const STASH_SKEIN_LENGTH_UNITS = ['m', 'yd'] as const;
export type StashSkeinLengthUnit = (typeof STASH_SKEIN_LENGTH_UNITS)[number];

export const STASH_AMOUNT_UNITS = ['skeins', 'g', 'oz', 'm', 'yd'] as const;
export type StashAmountUnit = (typeof STASH_AMOUNT_UNITS)[number];
/** Sane upper bounds (in the amount's own unit, and a skein's grams and yards) */
export const MAX_STASH_AMOUNT = 100000;
export const MAX_STASH_SKEIN = 10000;

export type StashInput = Omit<StashRecord, 'rev'>;

/** Entries go up together, up to MAX_STASH_PER_UPLOAD a request */
export const MAX_STASH_PER_UPLOAD = 100;
/** Colorways in My Stash that aren't deleted, per account */
export const STASH_LIMIT = 2000;
export const STASH_LIMIT_MESSAGE = `My Stash holds up to ${STASH_LIMIT.toLocaleString('en-US')} colorways`;

/** Per entry: the account's copy afterwards, or why it couldn't be saved */
export type StashUploadResult =
  | { entryId: string; entry: StashRecord; applied: boolean }
  | {
      entryId: string;
      error: 'STASH_LIMIT' | 'INVALID_REQUEST';
      message: string;
    };

/** A deleted project the account still keeps (the Trash). */
export type TrashedProjectMeta = {
  id: string;
  rev: number;
  title: string;
  deletedAt: number;
  sizeBytes: number;
};

export type ChangesResponse =
  | { fullResyncRequired: true; rev: number }
  | {
      fullResyncRequired: false;
      changes: ProjectMeta[];
      /** Palettes changed in the same revision range (absent from older servers) */
      palettes?: PaletteRecord[];
      /** The account's preferences, when they changed in the revision range (absent from older servers) */
      preferences?: PreferencesRecord;
      /** My Stash entries changed in the revision range, deleted ones too (absent from older servers) */
      stash?: StashRecord[];
      nextSince: number;
      hasMore: boolean;
    };

export type SyncErrorCode =
  | 'CONFLICT'
  | 'SYNC_PAUSED'
  | 'QUOTA_EXCEEDED'
  | 'STASH_LIMIT'
  | 'PROJECT_TOO_LARGE'
  | 'LENGTH_REQUIRED'
  | 'INVALID_REQUEST'
  | 'NOT_FOUND';
