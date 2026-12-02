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

// Opens the dialog for how much of a colorway is in My Stash (StashAmount):
// from its amount on the yarn's screen. Nothing leaves the page.

import StashAmount from '#lib/components/modals/StashAmount.svelte';
import { dialog } from '#lib/state/page-state.svelte.js';
import type { StashColorway } from '#lib/storage/stash.svelte.js';
import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';

export function openStashAmount(colorway: StashColorway, yarnName: string) {
  dialog.trigger({
    type: 'component',
    component: {
      ref: StashAmount,
      props: {
        entryId: colorway.entryId,
        name: colorway.name || colorway.hex,
        yarnName,
        hex: colorway.hex,
        current: {
          amount: colorway.amount,
          amountUnit: colorway.amountUnit,
          skeinGrams: colorway.skeinGrams,
          skeinYards: colorway.skeinYards,
        },
        defaultSkein: catalogYarnInfo(colorway.brandId, colorway.yarnId)?.skein,
      },
    },
    options: { title: 'Amount in My Stash', size: 'small' },
  });
}
