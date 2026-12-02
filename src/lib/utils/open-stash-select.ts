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

// Opens the dialog where colorways are checked for My Stash (AddStashYarn):
// at its yarn search (Add Yarn), or straight at one yarn's colorways (Edit
// Colorways on its screen). Nothing leaves the page.

import AddStashYarn from '#lib/components/modals/AddStashYarn.svelte';
import { dialog } from '#lib/state/page-state.svelte.js';

type YarnRef = { brandId: string; yarnId: string };

export function openStashSelect({
  yarn,
  title,
  onfinish,
  finalFocus,
}: {
  /** Open at this yarn's colorways instead of the search */
  yarn?: YarnRef;
  /** The dialog's header; "Add Yarn" with the search, "Choose Colorways" at a yarn */
  title?: string;
  /** Done has closed the dialog: the yarn it was for */
  onfinish?: (yarn: YarnRef) => void;
  /** Where the focus goes when it closes, however it closes, instead of back to what opened it */
  finalFocus?: () => HTMLElement | null;
}) {
  dialog.trigger({
    type: 'component',
    component: { ref: AddStashYarn, props: { yarn, onfinish } },
    options: {
      title: title ?? (yarn ? 'Choose Colorways' : 'Add Yarn'),
      size: yarn ? 'large' : 'small',
    },
  });
  // After trigger, which clears it
  if (finalFocus) dialog.finalFocus = finalFocus;
}
