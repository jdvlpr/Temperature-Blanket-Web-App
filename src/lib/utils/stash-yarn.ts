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

// What My Stash's pages say about a yarn beyond its colorways: its names and
// weight, from the catalog (loaded by myStash.load()), for a yarn with nothing
// in My Stash too.

import { ALL_YARN_WEIGHTS } from '#lib/constants/color-constants.js';
import { getBrands } from '#lib/data/yarns/colorways.svelte.js';
import { gramsInStash } from '#lib/stash/amounts.js';
import { skeinSizeOf, type SkeinSizes } from '#lib/stash/skein-sizes.js';
import type { StashColorway } from '#lib/storage/stash.svelte.js';
import type { Color } from '#lib/types/yarn-types.js';
import { getSortedPalette } from '#lib/utils/color-utils.js';

export type StashYarnInfo = {
  brandName: string;
  yarnName: string;
  /** "Worsted", when the catalog gives the yarn a weight */
  weightName?: string;
  /** The catalog's default skein size for the yarn, when it has one */
  skein?: { grams: number; yards: number };
};

/** A yarn from the catalog, or undefined when it isn't there (or isn't loaded yet) */
export function catalogYarnInfo(
  brandId: string,
  yarnId: string,
): StashYarnInfo | undefined {
  const brand = getBrands().find((b) => b.id === brandId);
  const yarn = brand?.yarns.find((y) => y.id === yarnId);
  if (!brand || !yarn) return undefined;
  return {
    brandName: brand.name,
    yarnName: yarn.name,
    weightName: yarn.weightId
      ? ALL_YARN_WEIGHTS.find((weight) => weight.id === yarn.weightId)?.name
      : undefined,
    skein: yarn.skein,
  };
}

/** "Worsted · 6 colorways · 2 no longer listed" */
export function stashYarnSummary({
  weightName,
  colorways,
  notListed,
}: {
  weightName?: string;
  colorways: number;
  notListed: number;
}): string {
  return [
    weightName,
    `${colorways.toLocaleString()} ${colorways === 1 ? 'colorway' : 'colorways'}`,
    notListed ? `${notListed.toLocaleString()} no longer listed` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Grams of a colorway in My Stash, for sorting by Most Yarn: its amount turned
 * to grams by the skein size (its own, else the person's for the yarn, else
 * the catalog's default). Null when there's no amount or it can't be turned
 * to grams.
 */
export function stashColorwayGrams(
  colorway: Parameters<typeof gramsInStash>[0] & {
    brandId: string;
    yarnId: string;
  },
  skeinSizes: SkeinSizes | undefined,
): number | null {
  return gramsInStash(
    colorway,
    catalogYarnInfo(colorway.brandId, colorway.yarnId),
    skeinSizeOf(skeinSizes, colorway.brandId, colorway.yarnId),
  );
}

/** Grams of a yarn in My Stash: its colorways' grams added up, leaving out
 * any that can't be turned to grams; null when none can */
export function stashYarnGrams(
  yarn: {
    colorways: Parameters<typeof stashColorwayGrams>[0][];
  },
  skeinSizes: SkeinSizes | undefined,
): number | null {
  let total: number | null = null;
  for (const colorway of yarn.colorways) {
    const grams = stashColorwayGrams(colorway, skeinSizes);
    if (grams !== null) total = (total ?? 0) + grams;
  }
  return total;
}

/** Whether a colorway in My Stash has no amount yet */
export const hasNoAmount = (colorway: {
  amount?: number | null;
  amountUnit?: string | null;
}) => typeof colorway.amount !== 'number' || !colorway.amountUnit;

/** How a yarn's page in My Stash orders its colorways */
export type StashColorwaySort = 'name' | 'color' | 'recent' | 'amount';

export const STASH_COLORWAY_SORTS = [
  { value: 'name', label: 'Name', details: 'A to Z' },
  { value: 'color', label: 'Color', details: 'Rainbow order, grays last' },
  { value: 'recent', label: 'Recently Added', details: 'Newest first' },
  {
    value: 'amount',
    label: 'Most Yarn by Weight',
    details: 'Most grams first; colorways with no amount last',
  },
] as const satisfies readonly {
  value: StashColorwaySort;
  label: string;
  details: string;
}[];

/**
 * A yarn's colorways in My Stash in a sort, as a new list: `name` keeps their
 * order (already A to Z), `color` is the finder's Hue order (by the catalog's
 * color, else the saved one), `recent` newest first, `amount` most grams first
 * with no amount last. Ties keep the A to Z order.
 */
export function sortStashColorways(
  colorways: StashColorway[],
  sort: StashColorwaySort,
  skeinSizes: SkeinSizes | undefined,
): StashColorway[] {
  switch (sort) {
    case 'recent':
      return [...colorways].sort((a, b) => b.addedAt - a.addedAt);
    case 'amount': {
      const grams = new Map(
        colorways.map((c) => [c, stashColorwayGrams(c, skeinSizes)]),
      );
      return [...colorways].sort(
        (a, b) => (grams.get(b) ?? -1) - (grams.get(a) ?? -1),
      );
    }
    case 'color': {
      const byId = new Map(colorways.map((c) => [c.entryId, c]));
      const colors = colorways.map((c) => ({
        ...(c.colorway ?? { name: c.name }),
        hex: c.colorway?.hex ?? c.hex,
        entryId: c.entryId,
      }));
      return (
        getSortedPalette({
          palette: colors,
          sortColors: 'rainbow',
        }) as (Color & {
          entryId: string;
        })[]
      )
        .map((color) => byId.get(color.entryId))
        .filter((c): c is StashColorway => !!c);
    }
    default:
      return [...colorways];
  }
}
