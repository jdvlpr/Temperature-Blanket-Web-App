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

// Yarn Needed: how much of each colorway a project takes, from one number the
// person measures (the yarn one average day or other unit takes) and what the
// design draws. Pure functions; the design's pieces are in
// $lib/utils/yarn-pieces.ts, and the reactive parts in
// $lib/state/yarn-needed.svelte.ts.
//
// A design draws pieces (a stitch run, a square's cells, a round, a band): each
// is one day's unit of work in one color, with a size that says how much yarn
// it takes next to the others (stitches, or area for rounds that grow). A day
// is whatever the weather holds an entry for: a day, or a week when grouped.
//
//   piece grams = average × piece size ÷ mean unit size
//
// where the mean unit size is the mean, over the counted days, of each day's
// pieces added up, so the total is the days times the average, however the
// sizes vary. Each colorway's pieces are added up (the same colorway in
// several gauges or ranges is one line). A fixed 10% is added for tails and
// tension, and what's short in My Stash is worked out from that figure.

import { gramsTo, weightUnitFor, formatWeight } from '#lib/stash/amounts.js';
import type { Unit } from '#lib/types/weather-types.js';
import type { Color } from '#lib/types/yarn-types.js';

/** The extra added to every figure, for tails, gauge and mistakes */
export const YARN_MARGIN = 0.1;

/** The project's hash parameter for the estimate: whole tenths of a gram */
export const YARN_HASH_KEY = 'y';

/** The most yarn one day's unit can take, in grams */
export const MAX_YARN_PER_UNIT = 10_000;

/** One piece a design draws, in one color, for one day */
export type YarnPiece = {
  /** Index into the weather the design draws (a day, or a week when grouped) */
  dayIndex: number;
  hex: string;
  /** How much yarn it takes next to the other pieces, in any one measure */
  size: number;
};

/** What a design's piece is called in "Yarn per ..." */
export type YarnUnit = 'row' | 'square' | 'round' | 'hexagon' | 'day' | 'week';

/** A colorway as the estimate groups them */
export type NeedColor = Pick<
  Color,
  'hex' | 'name' | 'brandId' | 'brandName' | 'yarnId' | 'yarnName'
>;

export type NeedLine = NeedColor & {
  /** Same colorway, same line: brand, yarn and name; a color with no yarn is its hex */
  key: string;
  /** From a catalog yarn, so My Stash can hold it */
  inCatalog: boolean;
  /** Grams the pieces add up to */
  grams: number;
  /** With the margin */
  padded: number;
};

export type YarnNeeded = {
  /** Days counted (those with pieces) */
  days: number;
  /** The average piece size per day that grams are scaled by */
  meanSize: number;
  lines: NeedLine[];
  /** All lines, with the margin */
  total: number;
  /** The day to make as a test: the one whose drawn size is closest to the mean */
  testDay: { dayIndex: number; colors: number } | null;
};

const lower = (hex: string | undefined) => (hex ?? '').toLowerCase();

/** A color's line: a catalog yarn's colorways by brand, yarn and name; else its hex */
export function needKey(color: NeedColor): string {
  return color.brandId && color.yarnId && color.name
    ? `${color.brandId}|${color.yarnId}|${color.name}`
    : `hex|${lower(color.hex)}`;
}

const hasYarn = (color: NeedColor) => !needKey(color).startsWith('hex|');

/** The piece sizes, days counted, and test day: everything but the colors */
function dayTotals(pieces: YarnPiece[], countedDays: number) {
  const totals = new Map<number, number>();
  const colors = new Map<number, Set<string>>();
  for (const piece of pieces) {
    if (
      !(piece.size > 0) ||
      !Number.isInteger(piece.dayIndex) ||
      piece.dayIndex < 0 ||
      piece.dayIndex >= countedDays
    )
      continue;
    totals.set(piece.dayIndex, (totals.get(piece.dayIndex) ?? 0) + piece.size);
    const hexes = colors.get(piece.dayIndex) ?? new Set<string>();
    hexes.add(lower(piece.hex));
    colors.set(piece.dayIndex, hexes);
  }
  return { totals, colors };
}

/** The day to make as a test (first one when several are as close), or null */
export function suggestTestDay(
  pieces: YarnPiece[],
  countedDays: number,
): YarnNeeded['testDay'] {
  const { totals, colors } = dayTotals(pieces, countedDays);
  if (!totals.size) return null;
  const mean = [...totals.values()].reduce((a, b) => a + b, 0) / totals.size;
  let best: number | null = null;
  for (const [dayIndex, total] of [...totals].sort((a, b) => a[0] - b[0])) {
    if (
      best === null ||
      Math.abs(total - mean) < Math.abs((totals.get(best) ?? 0) - mean) - 1e-9
    )
      best = dayIndex;
  }
  return best === null
    ? null
    : { dayIndex: best, colors: colors.get(best)?.size ?? 1 };
}

/**
 * What the project needs, by colorway. `countedDays` is how many of the
 * weather's days count (the ones so far); pieces outside them are left out.
 * `colors` are the gauges' colors, which say which colorway a piece's hex is
 * (first one with a hex, one with a yarn before one without). A piece in a
 * color no gauge has is left out of the lines but still counts toward the
 * day's size. Null when there's nothing to work out.
 */
export function yarnNeeded({
  pieces,
  gramsPerDay,
  countedDays,
  colors,
}: {
  pieces: YarnPiece[];
  gramsPerDay: number | null | undefined;
  countedDays: number;
  colors: NeedColor[];
}): YarnNeeded | null {
  if (!gramsPerDay || !(gramsPerDay > 0)) return null;
  const { totals } = dayTotals(pieces, countedDays);
  if (!totals.size) return null;
  const days = totals.size;
  const meanSize = [...totals.values()].reduce((a, b) => a + b, 0) / days;

  const byHex = new Map<string, NeedColor>();
  for (const color of colors) {
    const hex = lower(color.hex);
    if (!hex) continue;
    const known = byHex.get(hex);
    if (!known || (!hasYarn(known) && hasYarn(color))) byHex.set(hex, color);
  }

  const lines = new Map<string, NeedLine>();
  for (const piece of pieces) {
    if (
      !(piece.size > 0) ||
      !totals.has(piece.dayIndex) ||
      piece.dayIndex >= countedDays
    )
      continue;
    const color = byHex.get(lower(piece.hex));
    if (!color) continue;
    const key = needKey(color);
    const grams = (gramsPerDay * piece.size) / meanSize;
    const line = lines.get(key);
    if (line) line.grams += grams;
    else
      lines.set(key, {
        key,
        hex: lower(color.hex),
        name: color.name,
        brandId: color.brandId,
        brandName: color.brandName,
        yarnId: color.yarnId,
        yarnName: color.yarnName,
        inCatalog: !!color.brandId && !!color.yarnId,
        grams,
        padded: 0,
      });
  }
  const list = [...lines.values()];
  for (const line of list) line.padded = line.grams * (1 + YARN_MARGIN);
  list.sort((a, b) => b.grams - a.grams);
  return {
    days,
    meanSize,
    lines: list,
    total: list.reduce((sum, line) => sum + line.padded, 0),
    testDay: suggestTestDay(pieces, countedDays),
  };
}

/**
 * A figure rounded up to what's worth saying: 5 g, or a tenth of an ounce.
 * Up, so a shortfall is never understated.
 */
export function roundUpWeight(grams: number, units: Unit): number {
  if (!(grams > 0)) return 0;
  const unit = weightUnitFor(units);
  const step = unit === 'oz' ? 0.1 : 5;
  const value = gramsTo(grams, unit);
  // A hair under a step (floating point) isn't a step more
  const rounded = Math.ceil(value / step - 1e-9) * step;
  return unit === 'oz' ? rounded * (grams / value) : rounded;
}

/** "~180 g" */
export const formatNeeded = (padded: number, units: Unit): string =>
  `~${formatWeight(roundUpWeight(padded, units), units)}`;

/**
 * Against what My Stash holds (null: not in it, or no amount known): how much
 * short, by the figure shown (null when it covers it or the amount isn't known)
 */
export function shortBy(
  padded: number,
  inStash: number | null,
  units: Unit,
): number | null {
  if (inStash === null) return null;
  const short = roundUpWeight(padded, units) - inStash;
  // Under a gram (or a tenth of an ounce) is rounding, not short
  return short > (weightUnitFor(units) === 'oz' ? 2.8 : 0.99)
    ? roundUpWeight(short, units)
    : null;
}

/** The hash part for the estimate (`&y=…`), or '' when there isn't one */
export function yarnHashPart(grams: number | null | undefined): string {
  if (!grams || !(grams > 0)) return '';
  const tenths = Math.round(Math.min(grams, MAX_YARN_PER_UNIT) * 10);
  return tenths > 0 ? `&${YARN_HASH_KEY}=${tenths}` : '';
}

/** The estimate in a hash's `y` value (tenths of a gram), or undefined when it isn't a whole positive number */
export function parseYarnHash(value: string | undefined): number | undefined {
  if (!value || !/^\d{1,7}$/.test(value)) return undefined;
  const tenths = +value;
  return tenths > 0 ? Math.min(tenths / 10, MAX_YARN_PER_UNIT) : undefined;
}
