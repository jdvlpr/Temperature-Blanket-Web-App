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

// Using My Stash as the pool of colorways a palette is made from (matching a
// photo's colors, Random). Pure functions, so the rules (what counts as
// available, what the pool is, what to tell the person) are tested without the page.

import { colorwayKey } from '#lib/stash/resolve.js';
import type { Color } from '#lib/types/yarn-types.js';

/** What a My Stash choice says when it can't be used */
export const STASH_SIGN_IN_REASON = 'Sign in to use My Stash';
export const STASH_EMPTY_REASON = 'My Stash is empty';
export const STASH_LOADING_REASON = 'Loading My Stash…';
export const STASH_UNLISTED_REASON =
  'The colorways in My Stash are no longer listed';

/** The part of a My Stash yarn that picking from it needs */
type StashYarnLike = {
  colorways: { listed: boolean; colorway: unknown }[];
};

/** Whether a palette can be made from My Stash, and if not, why (never silent) */
export type StashPoolAvailability =
  { available: true; count: number } | { available: false; reason: string };

/**
 * Whether My Stash can be the pool: someone is signed in, it has loaded, and it
 * holds at least one colorway the catalog still lists ("No longer listed"
 * ones are skipped by matching).
 */
export function stashPoolAvailability({
  signedIn,
  ready,
  yarns,
}: {
  signedIn: boolean;
  /** My Stash and the catalog have loaded */
  ready: boolean;
  yarns: StashYarnLike[];
}): StashPoolAvailability {
  if (!signedIn) return { available: false, reason: STASH_SIGN_IN_REASON };
  if (!ready) return { available: false, reason: STASH_LOADING_REASON };
  let all = 0;
  let count = 0;
  for (const yarn of yarns)
    for (const colorway of yarn.colorways) {
      all++;
      if (colorway.listed && colorway.colorway) count++;
    }
  if (!all) return { available: false, reason: STASH_EMPTY_REASON };
  if (!count) return { available: false, reason: STASH_UNLISTED_REASON };
  return { available: true, count };
}

/**
 * The colorways of My Stash to choose from: those of `colorways` (the catalog,
 * with its links) that My Stash holds and still lists. Each once, in catalog order.
 */
export function stashPool<C extends Color>(
  yarns: { colorways: { listed: boolean; colorway: Color | null }[] }[],
  colorways: C[],
): C[] {
  const keyOf = ({ brandId, yarnId, hex, name }: Color) =>
    brandId && yarnId
      ? colorwayKey({ brandId, yarnId, hex: hex ?? '', name: name ?? '' })
      : null;
  const owned = new Set<string>();
  for (const yarn of yarns)
    for (const { listed, colorway } of yarn.colorways) {
      const key = listed && colorway ? keyOf(colorway) : null;
      if (key) owned.add(key);
    }
  const seen = new Set<string>();
  return colorways.filter((colorway) => {
    const key = keyOf(colorway);
    if (!key || !owned.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const countWords = (n: number) =>
  `${n.toLocaleString()} ${n === 1 ? 'colorway' : 'colorways'}`;

/**
 * Said when My Stash has fewer colorways than the palette has colors, and how
 * the photo matching deals with it: Auto Palette picks fewer colors, and colors
 * picked by hand may share a colorway. Null when there are enough.
 */
export function stashPhotoSizeNote(
  pool: number,
  colors: number,
): string | null {
  if (pool >= colors) return null;
  return `My Stash has only ${countWords(pool)}, so Auto Palette may pick fewer colors, and colors you pick by hand may share a colorway.`;
}

/**
 * Said under Random's Use My Stash when My Stash has fewer colorways than the
 * palette has colors: Random repeats colorways to fill the palette. Null when enough.
 */
export function stashRandomSizeNote(
  pool: number,
  colors: number,
): string | null {
  if (pool >= colors) return null;
  return `My Stash has only ${countWords(pool)}, so some colors repeat.`;
}
