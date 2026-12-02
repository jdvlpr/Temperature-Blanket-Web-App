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

// A person's skein size for a yarn (preferences.skeinSizes, a synced
// preference): the size of one skein of that yarn as they buy it, used by every
// colorway of the yarn that has no size of its own, now and later. Lookup order
// for a colorway: its own size, then this, then the catalog's default.
//
// The preference's exact JSON (the iPhone app reads and writes the same key):
//
//   skeinSizes: {
//     "<brandId>/<yarnId>": {
//       "grams": 50,          // number > 0, or null: weight not set
//       "yards": 105,         // number > 0, or null: length not set (never both null)
//       "weightUnit": "g",    // "g" | "oz": the unit it was typed in
//       "lengthUnit": "yd"    // "m" | "yd": the unit it was typed in
//     }
//   }
//
// Grams and yards are stored whatever the units, so the units only say how the
// size is shown back. Only yarns that differ from the catalog are listed; no
// entry means no size of one's own, and Reset to Default removes it. The whole
// map syncs as one value, the newest change winning (see $lib/sync/preferences).
// Pure, so the server can validate it.

import type {
  StashSkeinLengthUnit,
  StashSkeinWeightUnit,
} from '#lib/sync/protocol.js';

export type YarnSkeinSize = {
  grams: number | null;
  yards: number | null;
  weightUnit: StashSkeinWeightUnit;
  lengthUnit: StashSkeinLengthUnit;
};

/** `preferences.skeinSizes`, by `${brandId}/${yarnId}` */
export type SkeinSizes = Record<string, YarnSkeinSize>;

const MAX_SIZE = 10000;
const MAX_YARNS = 2000;
const KEY = /^[a-z0-9_]{1,64}\/[a-z0-9_]{1,64}$/;

/** A yarn's key in `skeinSizes` */
export const skeinSizeKey = (brandId: string, yarnId: string) =>
  `${brandId}/${yarnId}`;

/** The person's size for a yarn, or null */
export const skeinSizeOf = (
  sizes: SkeinSizes | null | undefined,
  brandId: string,
  yarnId: string,
): YarnSkeinSize | null => sizes?.[skeinSizeKey(brandId, yarnId)] ?? null;

const part = (value: unknown) =>
  value === null ||
  (typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= MAX_SIZE);

/** Whether `value` is one yarn's size as stored */
export function isValidYarnSkeinSize(value: unknown): value is YarnSkeinSize {
  if (!value || typeof value !== 'object') return false;
  const { grams, yards, weightUnit, lengthUnit } = value as Record<
    string,
    unknown
  >;
  return (
    part(grams) &&
    part(yards) &&
    (grams !== null || yards !== null) &&
    (weightUnit === 'g' || weightUnit === 'oz') &&
    (lengthUnit === 'm' || lengthUnit === 'yd')
  );
}

/** Whether `value` is a whole `skeinSizes` map that can be stored and synced */
export function isValidSkeinSizes(value: unknown): value is SkeinSizes {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  return (
    entries.length <= MAX_YARNS &&
    entries.every(([key, size]) => KEY.test(key) && isValidYarnSkeinSize(size))
  );
}

/** The map with one yarn's size set, or taken out when `size` is null; the map itself is not changed */
export function withSkeinSize(
  sizes: SkeinSizes | null | undefined,
  brandId: string,
  yarnId: string,
  size: YarnSkeinSize | null,
): SkeinSizes {
  const next = { ...sizes };
  const key = skeinSizeKey(brandId, yarnId);
  if (size) next[key] = size;
  else delete next[key];
  return next;
}
