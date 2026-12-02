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

// Reading sync requests. A save's body is the gzipped project exactly as the
// browser compressed it; its metadata travels in headers, so the Worker never
// has to decompress or parse the project.

import {
  MAX_STASH_AMOUNT,
  MAX_STASH_SKEIN,
  STASH_AMOUNT_UNITS,
  STASH_SKEIN_LENGTH_UNITS,
  STASH_SKEIN_WEIGHT_UNITS,
  SYNC_HEADERS,
  type PaletteInput,
  type StashInput,
} from '#lib/sync/protocol.js';
import { cleanName } from '#lib/utils/string-utils.js';
import {
  MAX_PALETTE_CODE_LENGTH,
  MAX_PALETTE_NAME_LENGTH,
  MAX_PROJECT_BYTES,
  MAX_STASH_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  PROJECT_ID_PATTERN,
  STASH_YARN_ID_PATTERN,
} from './store';

export type SaveHeaders = {
  baseRev: number | null;
  clientUpdatedAt: number;
  schemaVersion: number;
  title: string;
  contentHash: string;
  sizeBytes: number;
};

export type Parsed<T> =
  | { ok: true; value: T }
  | { ok: false; status: number; code: string; message: string };

const invalid = (message: string): Parsed<never> => ({
  ok: false,
  status: 400,
  code: 'INVALID_REQUEST',
  message,
});

const nonNegativeInteger = (value: string | null) =>
  value !== null && /^\d{1,15}$/.test(value) ? Number(value) : null;

export const isProjectId = (id: string) => PROJECT_ID_PATTERN.test(id);

/** A revision from a query parameter or header; null when absent or invalid. */
export const parseRev = nonNegativeInteger;

export function parseSaveHeaders(headers: Headers): Parsed<SaveHeaders> {
  const sizeBytes = nonNegativeInteger(headers.get('content-length'));
  if (!sizeBytes)
    return {
      ok: false,
      status: 411,
      code: 'LENGTH_REQUIRED',
      message: 'Content-Length is required',
    };
  if (sizeBytes > MAX_PROJECT_BYTES)
    return {
      ok: false,
      status: 413,
      code: 'PROJECT_TOO_LARGE',
      message: 'This project is too large to sync',
    };

  const baseRevHeader = headers.get(SYNC_HEADERS.baseRev);
  const baseRev = baseRevHeader ? nonNegativeInteger(baseRevHeader) : null;
  if (baseRevHeader && baseRev === null)
    return invalid('Invalid base revision');

  const clientUpdatedAt = nonNegativeInteger(
    headers.get(SYNC_HEADERS.clientUpdatedAt),
  );
  if (clientUpdatedAt === null) return invalid('Invalid update time');

  const schemaVersion = nonNegativeInteger(
    headers.get(SYNC_HEADERS.schemaVersion),
  );
  if (!schemaVersion || schemaVersion > 1000)
    return invalid('Invalid schema version');

  let title: string;
  try {
    title = decodeURIComponent(headers.get(SYNC_HEADERS.title) ?? '');
  } catch {
    return invalid('Invalid title');
  }
  title = cleanName(title, MAX_TITLE_LENGTH);

  const contentHash = headers.get(SYNC_HEADERS.contentHash) ?? '';
  if (!/^[0-9a-f]{64}$/.test(contentHash))
    return invalid('Invalid content hash');

  return {
    ok: true,
    value: {
      baseRev,
      clientUpdatedAt,
      schemaVersion,
      title,
      contentHash,
      sizeBytes,
    },
  };
}

const time = (value: unknown): number | null =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;

/** A palette save's JSON body. Palette and project IDs share one pattern. */
export function parsePaletteInput(body: unknown): Parsed<PaletteInput> {
  if (!body || typeof body !== 'object') return invalid('A body is required');
  const b = body as Record<string, unknown>;
  const createdAt = time(b.createdAt);
  const updatedAt = time(b.updatedAt);
  if (createdAt === null || updatedAt === null) return invalid('Invalid times');
  const deletedAt = b.deletedAt === null ? null : time(b.deletedAt);
  if (deletedAt === null && b.deletedAt !== null)
    return invalid('Invalid deletion time');
  const purged = b.purged === true;
  const code = typeof b.code === 'string' ? b.code : '';
  const name = typeof b.name === 'string' ? b.name : '';
  if (!purged && (!code || code.length > MAX_PALETTE_CODE_LENGTH))
    return invalid('Invalid palette code');
  return {
    ok: true,
    value: {
      name: cleanName(name, MAX_PALETTE_NAME_LENGTH),
      code,
      createdAt,
      updatedAt,
      deletedAt,
      purged,
    },
  };
}

/** A finite number above `min` (or at it, when `inclusive`) and at most `max` */
function inRange(
  value: unknown,
  min: number,
  max: number,
  inclusive: boolean,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    (inclusive ? value >= min : value > min) &&
    value <= max
  );
}

/**
 * One My Stash entry from a save's JSON body. Strict: the fields come from the
 * catalog, so anything else is a bug or someone poking. A name isn't cleaned,
 * since devices match it to the catalog exactly.
 */
export function parseStashInput(item: unknown): Parsed<StashInput> {
  if (!item || typeof item !== 'object') return invalid('An entry is required');
  const b = item as Record<string, unknown>;
  if (typeof b.entryId !== 'string' || !isProjectId(b.entryId))
    return invalid('Invalid entry ID');
  if (
    typeof b.brandId !== 'string' ||
    typeof b.yarnId !== 'string' ||
    !STASH_YARN_ID_PATTERN.test(b.brandId) ||
    !STASH_YARN_ID_PATTERN.test(b.yarnId)
  )
    return invalid('Invalid brand or yarn');
  if (typeof b.hex !== 'string' || !/^#[0-9a-f]{6}$/.test(b.hex))
    return invalid('Invalid hex');
  if (
    typeof b.name !== 'string' ||
    !b.name.trim() ||
    b.name.length > MAX_STASH_NAME_LENGTH ||
    // eslint-disable-next-line no-control-regex -- refusing them is the point
    /[\u0000-\u001f\u007f]/.test(b.name)
  )
    return invalid('Invalid name');
  const addedAt = time(b.addedAt);
  const updatedAt = time(b.updatedAt);
  if (addedAt === null || updatedAt === null) return invalid('Invalid times');
  if (typeof b.deleted !== 'boolean') return invalid('Invalid deleted flag');

  // Amounts are optional: a missing key stays missing (the store leaves the
  // account's value alone), an explicit null clears it
  const amounts: Partial<StashInput> = {};
  if ('amount' in b) {
    if (b.amount !== null && !inRange(b.amount, 0, MAX_STASH_AMOUNT, true))
      return invalid('Invalid amount');
    amounts.amount = b.amount as number | null;
  }
  if ('amountUnit' in b) {
    if (
      b.amountUnit !== null &&
      !(STASH_AMOUNT_UNITS as readonly unknown[]).includes(b.amountUnit)
    )
      return invalid('Invalid amount unit');
    amounts.amountUnit = b.amountUnit as StashInput['amountUnit'];
  }
  for (const key of ['skeinGrams', 'skeinYards'] as const) {
    if (!(key in b)) continue;
    if (b[key] !== null && !inRange(b[key], 0, MAX_STASH_SKEIN, false))
      return invalid('Invalid skein size');
    amounts[key] = b[key] as number | null;
  }
  if ('skeinWeightUnit' in b) {
    if (
      b.skeinWeightUnit !== null &&
      !(STASH_SKEIN_WEIGHT_UNITS as readonly unknown[]).includes(
        b.skeinWeightUnit,
      )
    )
      return invalid('Invalid skein weight unit');
    amounts.skeinWeightUnit =
      b.skeinWeightUnit as StashInput['skeinWeightUnit'];
  }
  if ('skeinLengthUnit' in b) {
    if (
      b.skeinLengthUnit !== null &&
      !(STASH_SKEIN_LENGTH_UNITS as readonly unknown[]).includes(
        b.skeinLengthUnit,
      )
    )
      return invalid('Invalid skein length unit');
    amounts.skeinLengthUnit =
      b.skeinLengthUnit as StashInput['skeinLengthUnit'];
  }
  return {
    ok: true,
    value: {
      entryId: b.entryId,
      brandId: b.brandId,
      yarnId: b.yarnId,
      hex: b.hex,
      name: b.name,
      addedAt,
      updatedAt,
      deleted: b.deleted,
      ...amounts,
    },
  };
}
