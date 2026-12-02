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
