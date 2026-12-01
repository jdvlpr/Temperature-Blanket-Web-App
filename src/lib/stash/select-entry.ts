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

// How the Yarn Colorway Finder opens in Select mode (picking colorways, then
// choosing what to do with them): `?select=1`, optionally with
// `f=<brandId>-<yarnId>` to show one yarn (the finder's own yarn filter).
// Select starts with nothing picked. My Library's Stash picks colorways for
// My Stash in a dialog instead (AddStashYarn), so nothing here sends people to
// the finder.

export type SelectEntry = {
  /** Start in Select mode */
  select: boolean;
};

/** What a finder address asks for: Select mode */
export function parseSelectEntry(
  search: string | URLSearchParams,
): SelectEntry {
  const params =
    typeof search === 'string' ? new URLSearchParams(search) : search;
  return { select: params.get('select') === '1' };
}
