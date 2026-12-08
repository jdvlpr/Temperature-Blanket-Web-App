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

import type { WeatherParam } from '#lib/types/gauge-types.js';

/** Rain and snow: amounts (the "height" gauges), where 0 means none fell. */
const HEIGHT_PARAMS: ReadonlySet<WeatherParam['id']> = new Set([
  'prcp',
  'snow',
]);

/**
 * Whether a section painted another value (Squares, Calendar, Hexagons) takes
 * the main value's color instead, with "Use Primary as Backup" on: when its
 * own value is missing, or it's rain or snow with none. A real 0 °C, or a
 * moon phase of 0, keeps its own color. The iPhone app's
 * `SectionedLink.fallsBack` matches it.
 */
export function fallsBackToPrimary(
  param: WeatherParam['id'],
  value: number | null | undefined,
): boolean {
  if (value === null || value === undefined) return true;
  return value === 0 && HEIGHT_PARAMS.has(param);
}
