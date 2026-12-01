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

// Addresses inside My Library › Stash. One page, /my-stash: the list of yarns,
// or one yarn's screen (`?yarn=<brandId>-<yarnId>`, the finder's own `f` form).
// Coming back to the list lands on that yarn's row (`#yarn-<brandId>-<yarnId>`).

const ID = '[a-z0-9_]{1,64}';
const KEY = new RegExp(`^(${ID})-(${ID})$`);

/** A yarn's key for addresses: ids never have dashes, so "malabrigo-rios" splits one way */
export const stashYarnKey = (brandId: string, yarnId: string) =>
  `${brandId}-${yarnId}`;

/** The yarn a key names, or null for anything else */
export function parseStashYarnKey(
  key: string | null | undefined,
): { brandId: string; yarnId: string } | null {
  const match = key ? KEY.exec(key) : null;
  return match ? { brandId: match[1], yarnId: match[2] } : null;
}

/** One yarn's screen */
export const stashYarnHref = (brandId: string, yarnId: string) =>
  `/my-stash?yarn=${stashYarnKey(brandId, yarnId)}`;

/** The id of a yarn's row in the list (and the address's hash that scrolls to it) */
export const stashRowId = (brandId: string, yarnId: string) =>
  `yarn-${stashYarnKey(brandId, yarnId)}`;

/** The list, scrolled to a yarn's row when one is given */
export const stashListHref = (yarn?: { brandId: string; yarnId: string }) =>
  yarn ? `/my-stash#${stashRowId(yarn.brandId, yarn.yarnId)}` : '/my-stash';

/** The yarn a list address's hash points at (`#yarn-malabrigo-rios`), if any */
export function parseStashRowHash(
  hash: string | null | undefined,
): { brandId: string; yarnId: string } | null {
  const value = (hash ?? '').replace(/^#/, '');
  return value.startsWith('yarn-') ? parseStashYarnKey(value.slice(5)) : null;
}
