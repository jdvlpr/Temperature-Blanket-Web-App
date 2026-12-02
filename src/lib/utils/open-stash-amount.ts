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
// from its amount on the yarn's screen, or from Yarn Needed's note about the
// default skein size. Nothing leaves the page.

import StashAmount from '#lib/components/modals/StashAmount.svelte';
import { dialog } from '#lib/state/page-state.svelte.js';
import {
  batchAmountSummary,
  type Skein,
  type StashAmountFields,
} from '#lib/stash/amounts.js';
import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';

/** A colorway in My Stash: a stash entry or a Stash list's colorway */
export type StashAmountTarget = {
  entryId: string;
  brandId: string;
  yarnId: string;
  name: string;
  hex: string;
} & StashAmountFields;

export function openStashAmount(colorway: StashAmountTarget, yarnName: string) {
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
          amount: colorway.amount ?? null,
          amountUnit: colorway.amountUnit ?? null,
          skeinGrams: colorway.skeinGrams ?? null,
          skeinYards: colorway.skeinYards ?? null,
          skeinWeightUnit: colorway.skeinWeightUnit ?? null,
          skeinLengthUnit: colorway.skeinLengthUnit ?? null,
        },
        defaultSkein: catalogYarnInfo(colorway.brandId, colorway.yarnId)?.skein,
      },
    },
    options: { title: 'Amount in My Stash', size: 'small' },
  });
}

/**
 * Opens the same dialog for several colorways of one yarn (Set Amount, Set
 * Skein Size from Select's Actions). Its fields start empty unless every one
 * has the same value; only filled fields are applied. `onsaved` runs after a
 * save, to end Select.
 */
export function openStashAmounts({
  colorways,
  kind,
  defaultSkein,
  onsaved,
  finalFocus,
}: {
  colorways: StashAmountTarget[];
  kind: 'amount' | 'skein';
  defaultSkein?: Skein;
  onsaved?: () => void;
  finalFocus?: () => HTMLElement | null;
}) {
  const { shared, ...summary } = batchAmountSummary(colorways, kind);
  dialog.trigger({
    type: 'component',
    component: {
      ref: StashAmount,
      props: {
        entryId: '',
        name: '',
        yarnName: '',
        hex: '',
        current: shared,
        defaultSkein,
        batch: {
          kind,
          entryIds: colorways.map((c) => c.entryId),
          ...summary,
          onsaved,
        },
      },
    },
    options: {
      title: kind === 'amount' ? 'Set Amount' : 'Set Skein Size',
      size: 'small',
    },
  });
  // After trigger, which clears it
  if (finalFocus) dialog.finalFocus = finalFocus;
}
