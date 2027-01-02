// Copyright (c) 2027, Thomas (https://github.com/jdvlpr)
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

// A colorway's name with its shade number (`Color.shade`), as it's written
// everywhere: the number after the name, "Violet 25". On a page, use
// `ColorwayName.svelte`, which shows the number lighter.

import type { Color } from '#lib/types/yarn-types.js';

type Named = Pick<Color, 'name' | 'shade'>;

/** "Violet 25", or '' for a color with no name */
export const colorwayTitle = (color: Named | null | undefined): string =>
  [color?.name, color?.shade].filter(Boolean).join(' ');

/**
 * Where a yarn's colorways had their shade number when it was part of the
 * name. What already goes by those names (released iPhone apps, the Yarn
 * Colorways API, My Stash entries) still gets or finds them.
 */
export type ShadeStyle =
  | 'number name'
  | 'name number'
  | 'number - name'
  | 'name - number'
  | 'name (number)';

/** The name as it was with the number in it ("White 1001", "26 - Pearl"), or just the name when it never was */
export function nameWithShade(
  { name = '', shade }: Named,
  style: ShadeStyle | undefined,
): string {
  if (!style || !shade) return name;
  return style.replace(/number|name/g, (part) =>
    part === 'name' ? name : shade,
  );
}

/** A colorway's name as it was with the number in it: in its yarn's style, or
 * its own `oldName` when it was written another way */
export const oldColorwayName = (
  color: Pick<Color, 'name' | 'shade' | 'oldName'>,
  style: ShadeStyle | undefined,
): string => color.oldName ?? nameWithShade(color, style);

/** Whether a colorway has the words typed in its name or number ("violet", "25", "violet 25", "25 violet") */
export function colorwayMatches(color: Named, text: string): boolean {
  const find = text.trim().toLowerCase();
  if (!find) return true;
  const title = colorwayTitle(color).toLowerCase();
  return (
    title.includes(find) ||
    (!!color.shade &&
      `${color.shade} ${color.name ?? ''}`.toLowerCase().includes(find))
  );
}
