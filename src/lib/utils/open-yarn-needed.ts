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

// Opens the Yarn Needed dialog (from design Settings, the Project menu, or a
// gauge color's "Needs about 180 g"). It's returnable, so a colorway's page
// opens in its place with Back to the list.

import YarnNeeded from '#lib/components/modals/YarnNeeded.svelte';
import YarnNeededColorway from '#lib/components/modals/YarnNeededColorway.svelte';
import { dialog } from '#lib/state/page-state.svelte.js';

export const YARN_NEEDED_TITLE = 'Yarn Needed';

/** The Yarn Needed dialog's options, also for opening it from the Project menu */
export const yarnNeededOptions = {
  title: YARN_NEEDED_TITLE,
  returnable: true,
} as const;

/** Opens Yarn Needed; with a line's key, straight on that colorway's page, with Back to the list */
export function openYarnNeeded(lineKey?: string) {
  dialog.trigger({
    type: 'component',
    component: { ref: YarnNeeded },
    options: yarnNeededOptions,
  });
  if (!lineKey) return;
  openYarnNeededColorway(lineKey);
  // It opened by itself: no slide in from the list, and Back finds the list
  // at its top (not where the last dialog was scrolled)
  dialog.direction = 'none';
  const list = dialog.stack.at(-1);
  if (list) list.scrollTop = 0;
}

/** A colorway's page, in place of the Yarn Needed list (opened from it) */
export function openYarnNeededColorway(lineKey: string) {
  dialog.trigger({
    type: 'component',
    component: { ref: YarnNeededColorway, props: { lineKey } },
    options: { title: YARN_NEEDED_TITLE },
  });
}
