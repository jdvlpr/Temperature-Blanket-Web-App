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

// Opens the Yarn Needed dialog (large: wide enough for the list and a pane), the same from design
// Settings, the Project menu, or a gauge color's Yarn Needed tile (that one
// with its colorway's row highlighted). On narrow screens a colorway's amount
// in My Stash opens in its place, with Back to the list; on wide ones it's a
// pane beside the list (YarnNeeded.svelte).

import YarnNeeded from '#lib/components/modals/YarnNeeded.svelte';
import YarnNeededColorway from '#lib/components/modals/YarnNeededColorway.svelte';
import { dialog } from '#lib/state/page-state.svelte.js';
import { newFeatures } from '#lib/storage/new-features.svelte.js';

export const YARN_NEEDED_TITLE = 'Yarn Needed';

/** The Yarn Needed dialog's options */
const yarnNeededOptions = {
  title: YARN_NEEDED_TITLE,
  size: 'large',
  returnable: true,
} as const;

/** Opens Yarn Needed; with a line's key, that colorway's row highlighted and scrolled to */
export function openYarnNeeded(highlight?: string) {
  newFeatures.markSeen('yarn-needed');
  dialog.trigger({
    type: 'component',
    component: { ref: YarnNeeded, props: highlight ? { highlight } : null },
    options: yarnNeededOptions,
  });
}

/** Narrow screens: a colorway's amount in My Stash in place of the list, as tall, with Back to it */
export function openYarnNeededColorway(lineKey: string) {
  dialog.trigger({
    type: 'component',
    component: {
      ref: YarnNeededColorway,
      props: {
        lineKey,
        // Saved or canceled: back to the list, its row highlighted
        onleave: () => {
          const list = dialog.stack.at(-1);
          if (list?.component.ref === YarnNeeded)
            list.component = {
              ...list.component,
              props: { ...list.component.props, highlight: lineKey },
            };
          dialog.dismiss();
        },
      },
    },
    options: {
      title: 'Amount in My Stash',
      size: 'large',
      keepHeight: true,
    },
  });
}
