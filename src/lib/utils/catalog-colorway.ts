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

import {
  ensureYarnData,
  getColorwaysWithAffiliateLinks,
} from '#lib/data/yarns/colorways.svelte.js';
import type { Color } from '#lib/types/yarn-types.js';

/**
 * A colorway as the catalog has it, with its yarn's names and link, or null.
 * By its yarn and color, and its name when two share a color. Throws if the
 * yarn list doesn't load.
 */
export async function findCatalogColorway({
  brandId,
  yarnId,
  hex,
  name,
}: {
  brandId?: string | null;
  yarnId?: string | null;
  hex?: string;
  name?: string;
}): Promise<Color | null> {
  await ensureYarnData();
  const matches = getColorwaysWithAffiliateLinks().filter(
    (c) =>
      c.brandId === brandId &&
      c.yarnId === yarnId &&
      c.hex?.toLowerCase() === hex?.toLowerCase(),
  );
  return matches.find((c) => c.name === name) ?? matches[0] ?? null;
}
