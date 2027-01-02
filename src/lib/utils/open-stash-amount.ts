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

// Opens the dialog for how much of a colorway is in My Stash (StashAmount)
// from its amount on the yarn's screen. Yarn Needed's colorway page shows the
// same form in place (stashAmountProps). Nothing leaves the page.

import { colorwayTitle } from '#lib/utils/colorway-name.js';
import StashAmount from '#lib/components/modals/StashAmount.svelte';
import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
import { addedAmountPrompt } from '#lib/stash/added-amount.js';
import { dialog } from '#lib/state/page-state.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';
import { myStash } from '#lib/storage/stash.svelte.js';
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
  shade?: string;
  hex: string;
} & StashAmountFields;

/** The yarn a colorway save can set the skein size for: its colorways that have a size of their own now */
const yarnOf = (brandId: string, yarnId: string) => ({
  brandId,
  yarnId,
  ownEntryIds: (myStash.yarn(brandId, yarnId)?.colorways ?? [])
    .filter((c) => c.skeinGrams != null || c.skeinYards != null)
    .map((c) => c.entryId),
});

/** StashAmount's props for one colorway: in its own dialog, or on Yarn Needed's colorway page */
export function stashAmountProps(
  colorway: StashAmountTarget,
  yarnName: string,
) {
  return {
    entryId: colorway.entryId,
    name: colorwayTitle(colorway) || colorway.hex,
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
    yarnSize: skeinSizeOf(
      preferences.value.skeinSizes,
      colorway.brandId,
      colorway.yarnId,
    ),
    yarn: yarnOf(colorway.brandId, colorway.yarnId),
  };
}

export function openStashAmount(
  colorway: StashAmountTarget,
  yarnName: string,
  finalFocus?: () => HTMLElement | null,
  /** Asked right after it went into My Stash (Skip, and Save needs an amount) */
  added = false,
) {
  dialog.trigger({
    type: 'component',
    component: {
      ref: StashAmount,
      props: { ...stashAmountProps(colorway, yarnName), added },
    },
    options: { title: 'Amount in My Stash', size: 'small' },
  });
  // After trigger, which clears it
  if (finalFocus) dialog.finalFocus = finalFocus;
}

/** How to ask the amount after an add: where the focus goes once it's done */
export type AskAmount = { finalFocus?: () => HTMLElement | null };

/**
 * Right after colorways go into My Stash, asks how much there is: Amount in My
 * Stash for one, Set Amount for several of one yarn, nothing for several
 * yarns. Never over an open dialog, which it would replace and lose what is
 * in it. True when it opened.
 */
export function askAddedAmount(
  addedIds: readonly string[],
  { finalFocus }: AskAmount = {},
): boolean {
  if (dialog.opened) return false;
  const prompt = addedAmountPrompt(myStash.entriesById(addedIds), addedIds);
  if (!prompt) return false;
  const first = prompt.kind === 'one' ? prompt.entry : prompt.entries[0];
  const info = catalogYarnInfo(first.brandId, first.yarnId);
  const yarnName = info ? `${info.brandName} - ${info.yarnName}` : '';
  if (prompt.kind === 'one')
    openStashAmount(prompt.entry, yarnName, finalFocus, true);
  else
    openStashAmounts({
      colorways: prompt.entries,
      kind: 'amount',
      yarnName,
      defaultSkein: info?.skein,
      finalFocus,
      added: true,
    });
  return true;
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
  yarnName,
  defaultSkein,
  onsaved,
  finalFocus,
  added = false,
}: {
  colorways: StashAmountTarget[];
  /** "Brand - Yarn" */
  yarnName: string;
  kind: 'amount' | 'skein';
  defaultSkein?: Skein;
  onsaved?: () => void;
  finalFocus?: () => HTMLElement | null;
  /** Asked right after they went into My Stash (Skip, and Save needs an amount) */
  added?: boolean;
}) {
  const { shared, ...summary } = batchAmountSummary(colorways, kind);
  dialog.trigger({
    type: 'component',
    component: {
      ref: StashAmount,
      props: {
        entryId: '',
        name: '',
        yarnName,
        hex: '',
        current: shared,
        defaultSkein,
        yarnSize: colorways[0]
          ? skeinSizeOf(
              preferences.value.skeinSizes,
              colorways[0].brandId,
              colorways[0].yarnId,
            )
          : null,
        yarn: colorways[0]
          ? yarnOf(colorways[0].brandId, colorways[0].yarnId)
          : undefined,
        batch: {
          kind,
          entryIds: colorways.map((c) => c.entryId),
          ...summary,
          onsaved,
        },
        added,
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

/**
 * Opens "Skein Size for This Yarn": the person's skein size for every
 * colorway of the yarn that has none of its own (a synced preference). If some
 * of `colorways` have a size of their own, the dialog offers to clear it.
 */
export function openYarnSkeinSize({
  brandId,
  yarnId,
  yarnName,
  colorways,
  finalFocus,
}: {
  brandId: string;
  yarnId: string;
  /** "Brand - Yarn" */
  yarnName: string;
  colorways: (StashAmountFields & { entryId: string })[];
  finalFocus?: () => HTMLElement | null;
}) {
  const size = skeinSizeOf(preferences.value.skeinSizes, brandId, yarnId);
  dialog.trigger({
    type: 'component',
    component: {
      ref: StashAmount,
      props: {
        entryId: '',
        name: '',
        yarnName,
        hex: '',
        current: {
          amount: null,
          amountUnit: null,
          skeinGrams: size?.grams ?? null,
          skeinYards: size?.yards ?? null,
          skeinWeightUnit: size?.weightUnit ?? null,
          skeinLengthUnit: size?.lengthUnit ?? null,
        },
        defaultSkein: catalogYarnInfo(brandId, yarnId)?.skein,
        yarnSize: size,
        forYarn: {
          brandId,
          yarnId,
          ownEntryIds: colorways
            .filter((c) => c.skeinGrams != null || c.skeinYards != null)
            .map((c) => c.entryId),
        },
      },
    },
    options: { title: 'Skein Size for This Yarn', size: 'small' },
  });
  // After trigger, which clears it
  if (finalFocus) dialog.finalFocus = finalFocus;
}
