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

// A link opening a project that's saved here (its ?project= is one of this
// browser's): whether the link holds the project as it's saved. When it
// doesn't, as when the saved one is a copy of a gallery page edited since,
// or a friend's project changed since it was first opened, the planner asks
// which to open (LinkHasSavedProject) rather than mix the two.

import { NAME_HASH_KEY } from '#lib/utils/project-name-link.js';

// The hash's settings, in any order; the name a shared link carries isn't one
const settings = (href: string) => {
  const hash = href.includes('#') ? href.slice(href.indexOf('#') + 1) : '';
  return hash
    .split('&')
    .filter((part) => part && !part.startsWith(`${NAME_HASH_KEY}=`))
    .sort();
};

/** Whether `linkHref` opens the saved project as it is (`savedHref`, its
 * stored link). A link naming only the project, with no locations in its
 * hash (as sync and the Trash make), always does. */
export function linkMatchesSaved(savedHref: string, linkHref: string) {
  const link = settings(linkHref);
  if (!link.some((part) => part.startsWith('l='))) return true;
  return settings(savedHref).join('&') === link.join('&');
}
