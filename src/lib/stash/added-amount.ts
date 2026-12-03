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

// After colorways go into My Stash, their amount is asked for right away:
// one colorway gets Amount in My Stash, several of one yarn get Set Amount,
// and colorways of several yarns get nothing (only the toast).

type Added = { entryId: string; brandId: string; yarnId: string };

export type AddedAmountPrompt<T extends Added> =
  { kind: 'one'; entry: T } | { kind: 'several'; entries: T[] } | null;

/** What to ask after an add: `addedIds` are the entries it made, found in `entries` */
export function addedAmountPrompt<T extends Added>(
  entries: readonly T[],
  addedIds: readonly string[],
): AddedAmountPrompt<T> {
  const ids = new Set(addedIds);
  const added = entries.filter((e) => ids.has(e.entryId));
  if (!added.length) return null;
  if (added.length === 1) return { kind: 'one', entry: added[0] };
  const [{ brandId, yarnId }] = added;
  if (added.some((e) => e.brandId !== brandId || e.yarnId !== yarnId))
    return null;
  return { kind: 'several', entries: added };
}
