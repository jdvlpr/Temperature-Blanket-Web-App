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

// The words for Yarn Needed's test swatch: which days it covers and what is
// in it. Pure; the numbers come from $lib/state/yarn-needed.svelte.ts.

import type { TISO8601DateString } from '#lib/types/weather-types.js';
import type { YarnUnit } from '#lib/utils/yarn-needed.js';

/**
 * "Jan 1" or "Jan 1–7, 2025" (the days are the weather's, which are UTC dates,
 * so they are never shifted by the time zone). A span in one month is closed
 * up ("1–7"); the year is added when asked.
 */
export function swatchDates(
  first: TISO8601DateString,
  last: TISO8601DateString,
  year: boolean,
): string {
  const format = new Intl.DateTimeFormat(undefined, {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(year && { year: 'numeric' }),
  });
  const from = new Date(`${first}T00:00:00Z`);
  if (!(last > first)) return format.format(from);
  return format
    .formatRange(from, new Date(`${last}T00:00:00Z`))
    .replace(/\s+/g, ' ')
    .replace(/(\d) [–-] (\d)/, '$1–$2');
}

const stitchesOf = (size: number) => {
  const stitches = Math.max(Math.round(size), 1);
  return `${stitches} ${stitches === 1 ? 'stitch' : 'stitches'}`;
};

/**
 * What's in a test swatch of `units` units whose size is `size`: the stitches
 * where the design counts them ("1 row of 300 stitches", "120 stitches"), else
 * its units ("1 square", "the first 7 rounds")
 */
export function swatchDetail({
  units,
  size,
  noun,
  stitches,
  fixedRow,
}: {
  units: number;
  /** What the swatch takes, in stitches where `stitches` */
  size: number;
  noun: YarnUnit;
  /** The design's pieces are stitches (Rows, Continuous Square, Daytime Rows) */
  stitches: boolean;
  /** A day is one row of a fixed length (Rows) */
  fixedRow: boolean;
}): string {
  if (stitches)
    return units === 1 && fixedRow
      ? `1 row of ${stitchesOf(size)}`
      : stitchesOf(size);
  return units === 1 ? `1 ${noun}` : `the first ${units} ${noun}s`;
}

/** "Make a test swatch for Jan 1, 2025 (1 row of 300 stitches), weigh it, and enter its weight here." */
export const swatchHint = (dates: string, detail: string) =>
  `Make a test swatch for ${dates} (${detail}), weigh it, and enter its weight here.`;
