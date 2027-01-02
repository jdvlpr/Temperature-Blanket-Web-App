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

import type { Brand, Color, Yarn } from '#lib/types/yarn-types.js';
import { oldColorwayName } from '#lib/utils/colorway-name.js';
import chroma from 'chroma-js';

// The yarn brand dataset (~1.2MB) is heavy, so it's kept out of every
// static import graph and only fetched here, on demand, via ensureYarnData().
// Everything below reads these warmed, module-level caches synchronously.
let brands = $state<Brand[]>([]);
let colorwaysWithLinks = $state<Color[]>([]);
let allColorways = $state<Color[]>([]);
let loadPromise: Promise<void> | null = null;

/**
 * Dynamically imports the yarn brand dataset and derives the colorway
 * lookups from it. Safe to call repeatedly/concurrently -- the import and
 * derivation only run once.
 */
export function ensureYarnData(): Promise<void> {
  if (!loadPromise) loadPromise = loadYarnData();
  return loadPromise;
}

async function loadYarnData(): Promise<void> {
  const { brands: loadedBrands } = await import('#lib/data/yarns/brands.js');
  brands = loadedBrands;
  colorwaysWithLinks = buildColorwaysWithLinks(loadedBrands);
  allColorways = buildAllColorways(loadedBrands);
}

export function getBrands(): Brand[] {
  return brands;
}

export function getColorwaysWithLinks(): Color[] {
  return colorwaysWithLinks;
}

export function getAllColorways(): Color[] {
  return allColorways;
}

export function isYarnDataLoaded(): boolean {
  return brands.length > 0;
}

/** A colorway's name from when its number was part of it, if it ever was */
const oldNameOf = (color: Color, yarn: Yarn): string | undefined =>
  color.oldName || (color.shade && yarn.shadeInName)
    ? oldColorwayName(color, yarn.shadeInName)
    : undefined;

/** Every colorway with its link (`variant_href`: its own page, or its source's) */
function buildColorwaysWithLinks(brandsList: Brand[]): Color[] {
  return brandsList.flatMap((brand) => {
    return brand.yarns.flatMap((yarn) => {
      return yarn.colorways.flatMap((colorway) => {
        const unavailable = !!colorway.source?.unavailable;
        const unlisted = !!colorway.source?.unlisted || undefined;

        return colorway.colors.map((color) => {
          const variant_href = color?.variant_href || colorway.source.href;
          // Normalize hex values using chroma
          const hex = color.hex ? chroma(color.hex).hex() : color.hex;

          return {
            ...color,
            oldName: oldNameOf(color, yarn),
            hex,
            variant_href,
            brandName: brand.name,
            brandId: brand.id,
            yarnId: yarn.id,
            yarnName: yarn.name,
            yarnWeightId: yarn.weightId,
            // For Link Unavailable and Unlisted: when its colors were read
            dateAccessed: colorway.source.accessed,
            unavailable,
            unlisted,
            unlistedDate: colorway.source?.unlisted || undefined,
          };
        });
      });
    });
  });
}

function buildAllColorways(brandsList: Brand[]): Color[] {
  return brandsList.flatMap((brand) => {
    return brand.yarns.flatMap((yarn) => {
      return yarn.colorways.flatMap((colorway) => {
        return colorway.colors.map((color) => {
          const href = color?.variant_href || colorway.source.href;
          const hex = color.hex ? chroma(color.hex).hex() : color.hex;
          return {
            name: color.name,
            shade: color.shade,
            oldName: oldNameOf(color, yarn),
            hex,
            brandId: brand.id,
            brandName: brand.name,
            yarnId: yarn.id,
            yarnName: yarn.name,
            yarnWeightId: yarn.weightId,
            dateAccessed: colorway.source.accessed,
            href,
            unavailable: !!colorway.source?.unavailable || undefined,
            unavailableDate: colorway.source?.unavailable || undefined,
            unlisted: !!colorway.source?.unlisted || undefined,
            unlistedDate: colorway.source?.unlisted || undefined,
            multipleVersions: color.multipleVersions,
            added: color.added,
          };
        });
      });
    });
  });
}
