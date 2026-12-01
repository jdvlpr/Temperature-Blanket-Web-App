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

// How a page opens the Yarn Colorway Finder in Select mode (choosing colorways
// for My Stash): `?select=1`, optionally with `f=<brandId>-<yarnId>` to show one
// yarn (the finder's own yarn filter) and `return=<path>` to go back to when
// Select mode ends (Done or Cancel). See the plan's "Select mode entry (web)".

/** A same-site path (with query and hash) to return to, or null for anything else */
export function stashReturnPath(
  value: string | null | undefined,
): string | null {
  if (!value || !value.startsWith('/')) return null;
  // "//host" and "/\host" are other sites to browsers
  if (value.startsWith('//') || value.startsWith('/\\')) return null;
  // Control characters have no place in a path
  // eslint-disable-next-line no-control-regex -- refusing them is the point
  if (/[\u0000-\u001f]/.test(value)) return null;
  try {
    const url = new URL(value, 'https://temperature-blanket.com');
    if (url.origin !== 'https://temperature-blanket.com') return null;
    // Dot segments can leave "//host" behind ("/..//host")
    if (url.pathname.startsWith('//') || url.pathname.startsWith('/\\'))
      return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export type SelectEntry = {
  /** Start in Select mode */
  select: boolean;
  /** Where Done and Cancel go back to, when given and safe */
  returnTo: string | null;
};

/** What a finder address asks for: Select mode, and where to return to */
export function parseSelectEntry(
  search: string | URLSearchParams,
): SelectEntry {
  const params =
    typeof search === 'string' ? new URLSearchParams(search) : search;
  const select = params.get('select') === '1';
  return {
    select,
    returnTo: select ? stashReturnPath(params.get('return')) : null,
  };
}

/** The finder's address for Select mode on one yarn, returning to `returnTo` when Select mode ends (for My Library › Stash) */
export function selectModeHref(options: {
  brandId?: string;
  yarnId?: string;
  returnTo?: string;
}): string {
  const params = new URLSearchParams({ select: '1' });
  if (options.brandId && options.yarnId)
    params.set('f', `${options.brandId}-${options.yarnId}`);
  const returnTo = stashReturnPath(options.returnTo);
  if (returnTo) params.set('return', returnTo);
  return `/yarn-colorway-finder?${params.toString()}`;
}
