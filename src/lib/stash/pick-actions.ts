// Copyright (c) 2026, Thomas (https://github.com/jdvlpr)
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

// What the finder's Select mode says and copies for its Actions menu. Plain
// functions of the picks and the counts, so the wording and the limits are
// tested without the page.

import type { Color } from '#lib/types/yarn-types.js';

/** The most colors a palette holds, so the most picks that can become one */
export const MAX_PALETTE_PICKS = 40;

/** The most colorways Select All Shown takes at once */
export const MAX_SELECT_ALL = 500;

/** Why an action that needs picks can't be chosen yet, or null when it can */
export const needsPicks = (picked: number): string | null =>
  picked === 0 ? 'Pick colorways first' : null;

/** Why Create Palette and Start a Project with Them can't be chosen, or null */
export const paletteReason = (picked: number): string | null =>
  needsPicks(picked) ??
  (picked > MAX_PALETTE_PICKS
    ? `A palette holds up to ${MAX_PALETTE_PICKS} colors`
    : null);

/** Why Select All Shown can't be chosen (shown = the colorways matching now), or null */
export const selectAllReason = (shown: number): string | null => {
  if (shown === 0) return 'No colorways shown';
  return shown > MAX_SELECT_ALL
    ? `Up to ${MAX_SELECT_ALL} at a time. Narrow the list first`
    : null;
};

/** The bar's count: "3 selected" */
export const selectedCount = (picked: number): string =>
  `${picked.toLocaleString()} selected`;

/** Copy Hex Codes: "#112233, #aabbcc", which Paste Colors reads as it is */
export const hexCodesText = (colors: Pick<Color, 'hex'>[]): string =>
  colors
    .map((color) => color.hex)
    .filter(Boolean)
    .join(', ');

/** One colorway's full name: "Malabrigo Rios Teal" */
export const fullName = (
  color: Pick<Color, 'brandName' | 'yarnName' | 'name'>,
): string =>
  [color.brandName, color.yarnName, color.name].filter(Boolean).join(' ');

/** Copy Names: one "Brand Yarn Name" a line */
export const namesText = (
  colors: Pick<Color, 'brandName' | 'yarnName' | 'name'>[],
): string => colors.map(fullName).join('\n');

/** What the toast says was copied: "Copied 3 hex codes" */
export const messageForCopiedHexes = (count: number): string =>
  `Copied ${count.toLocaleString()} hex ${count === 1 ? 'code' : 'codes'}`;

/** "Copied 3 names" */
export const messageForCopiedNames = (count: number): string =>
  `Copied ${count.toLocaleString()} ${count === 1 ? 'name' : 'names'}`;

/** Select My Stash found none of the colorways shown in My Stash */
export const NONE_OF_SHOWN_IN_STASH =
  'None of the colorways shown are in My Stash';
