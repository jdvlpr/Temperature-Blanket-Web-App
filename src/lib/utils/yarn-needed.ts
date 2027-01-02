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

// Yarn Needed: how much of each colorway a project takes, from one weight the
// person measures (a test swatch: the first few days' units of the design, made
// and weighed) and what the design draws. Pure functions; the design's pieces
// are in $lib/utils/yarn-pieces.ts, and the reactive parts in
// $lib/state/yarn-needed.svelte.ts.
//
// A design draws pieces (a stitch run, a square's cells, a round, a band): each
// is one day's unit of work in one color, with a size that says how much yarn
// it takes next to the others (stitches, or area for rounds that grow). A day
// is whatever the weather holds an entry for: a day, or a week when grouped.
//
//   piece grams = measured grams × piece size ÷ size of the swatch's units
//
// where the swatch is the first N units from the start of the project, so the
// measurement is the real start of the project, not an average. Each
// colorway's pieces are added up (the same colorway in several gauges or ranges
// is one line). A fixed 10% is added for tails and tension. The days already
// made (Progress) are worked out the same way: My Stash's amount is what's left,
// so what's short is the figure less what's made, less what My Stash holds.

import {
  formatWeight,
  gramsInStash,
  gramsTo,
  skeinSizeFor,
  type Skein,
  type StashAmountFields,
  type YarnUnits,
} from '#lib/stash/amounts.js';
import type { YarnSkeinSize } from '#lib/stash/skein-sizes.js';
import type { Color } from '#lib/types/yarn-types.js';

/** The extra added to every figure, for tails, gauge and mistakes */
export const YARN_MARGIN = 0.1;

/** The project's hash parameter for the estimate: `<tenths of a gram>-<units>` */
export const YARN_HASH_KEY = 'y';

/** The most a test swatch can weigh, in grams */
export const MAX_YARN_SWATCH = 10_000;

/** The most units (days or weeks) a test swatch can be */
export const MAX_YARN_SWATCH_UNITS = 99_999;

/** A weighed test swatch: what the first `units` units of the project weigh */
export type YarnMeasure = {
  /** Grams, to a tenth */
  grams: number;
  /** How many units (days, or weeks when grouped) from the start it covers */
  units: number;
};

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
  | 'hex'
  | 'name'
  | 'shade'
  | 'multipleVersions'
  | 'brandId'
  | 'brandName'
  | 'yarnId'
  | 'yarnName'
>;

export type NeedLine = NeedColor & {
  /** Same colorway, same line (see `needKey`) */
  key: string;
  /** From a catalog yarn, so My Stash can hold it */
  inCatalog: boolean;
  /** Grams the pieces add up to */
  grams: number;
  /** With the margin */
  padded: number;
  /** Of `padded`, what the days already made took (with the margin too) */
  made: number;
  /** The first day (index into the weather) with a piece in it */
  firstDay: number;
  /** What each gauge color (range) it's in takes, with the margin, in the gauges' order; one part when it's in only one */
  parts: NeedPart[];
};

/** A gauge's color (range), by its gauge and place in it */
export type RangeRef = { gaugeId: string; index: number };

/** What one gauge color takes of a colorway's line */
export type NeedPart = RangeRef & { padded: number };

export type YarnNeeded = {
  /** Days counted (those with pieces) */
  days: number;
  /** The size of the swatch's units, which the measured grams are scaled by */
  swatchSize: number;
  lines: NeedLine[];
  /** All lines, with the margin */
  total: number;
};

const lower = (hex: string | undefined) => (hex ?? '').toLowerCase();

/**
 * A color's line: a catalog yarn's colorways by brand, yarn, hex and name (two
 * shades can share a name); else its hex. Colorways with Multiple Versions are
 * one real yarn in several hexes, so they go by name without the hex.
 */
export function needKey(color: NeedColor): string {
  return color.brandId && color.yarnId && color.name
    ? `${color.brandId}|${color.yarnId}|${color.multipleVersions ? '' : lower(color.hex)}|${color.name}`
    : `hex|${lower(color.hex)}`;
}

const hasYarn = (color: NeedColor) => !needKey(color).startsWith('hex|');

const counts = (piece: YarnPiece) =>
  piece.size > 0 && Number.isInteger(piece.dayIndex) && piece.dayIndex >= 0;

/** Each day's pieces added up, for the days below `limit` */
function dayTotals(pieces: YarnPiece[], limit: number) {
  const totals = new Map<number, number>();
  for (const piece of pieces) {
    if (!counts(piece) || piece.dayIndex >= limit) continue;
    totals.set(piece.dayIndex, (totals.get(piece.dayIndex) ?? 0) + piece.size);
  }
  return totals;
}

/** The size of the first `units` units (days) of the design: what a swatch of them takes */
export function swatchSize(pieces: YarnPiece[], units: number): number {
  let sum = 0;
  for (const total of dayTotals(pieces, units).values()) sum += total;
  return sum;
}

/**
 * How many units a test swatch is, from the start: 1 when the days are all the
 * same size; else the fewest whose total reaches the mean day's size, so it's
 * about an average day's yarn and can be weighed. Of the days so far (1 with none).
 */
export function suggestSwatchUnits(
  pieces: YarnPiece[],
  countedDays: number,
): number {
  const totals = dayTotals(pieces, countedDays);
  if (totals.size < 2) return 1;
  const sizes = [...totals].sort((a, b) => a[0] - b[0]).map(([, size]) => size);
  const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
  if (sizes.every((size) => Math.abs(size - sizes[0]) < 1e-9)) return 1;
  let cumulative = 0;
  for (let n = 1; n <= sizes.length; n++) {
    cumulative += sizes[n - 1];
    if (cumulative >= mean - 1e-9) return n;
  }
  return sizes.length;
}

/**
 * What the project needs, by colorway. `countedDays` is how many of the
 * weather's days count (the ones so far); pieces outside them are left out.
 * `colors` are the gauges' colors, which say which colorway a piece's hex is
 * (first one with a hex, one with a yarn before one without). A piece in a
 * color no gauge has is left out of the lines but still counts toward the
 * swatch's size. Null when there's nothing to work out.
 */
export function yarnNeeded({
  pieces,
  measure,
  countedDays,
  colors,
  madeDays = 0,
  rangesAt,
  gaugeOrder = [],
}: {
  pieces: YarnPiece[];
  measure: YarnMeasure | null | undefined;
  countedDays: number;
  colors: NeedColor[];
  /** How many units from the start are made (Progress): their yarn is each line's `made` */
  madeDays?: number;
  /** The gauge colors that drew a day's piece of a color: the ranges of that color its values fall in (several share it evenly) */
  rangesAt?: (dayIndex: number, hex: string) => RangeRef[];
  /** The gauges' ids in order, so parts list as the gauges do */
  gaugeOrder?: string[];
}): YarnNeeded | null {
  if (!measure || !(measure.grams > 0) || !(measure.units >= 1)) return null;
  const totals = dayTotals(pieces, countedDays);
  if (!totals.size) return null;
  const size = swatchSize(pieces, measure.units);
  if (!(size > 0)) return null;
  const days = totals.size;

  const byHex = new Map<string, NeedColor>();
  for (const color of colors) {
    const hex = lower(color.hex);
    if (!hex) continue;
    const known = byHex.get(hex);
    if (!known || (!hasYarn(known) && hasYarn(color))) byHex.set(hex, color);
  }

  const lines = new Map<string, NeedLine>();
  const madeGrams = new Map<string, number>();
  const partGrams = new Map<string, Map<string, NeedPart>>();
  for (const piece of pieces) {
    if (!counts(piece) || !totals.has(piece.dayIndex)) continue;
    const color = byHex.get(lower(piece.hex));
    if (!color) continue;
    const key = needKey(color);
    const grams = (measure.grams * piece.size) / size;
    if (piece.dayIndex < madeDays)
      madeGrams.set(key, (madeGrams.get(key) ?? 0) + grams);
    const refs = rangesAt?.(piece.dayIndex, lower(piece.hex)) ?? [];
    if (refs.length) {
      const parts = partGrams.get(key) ?? new Map<string, NeedPart>();
      partGrams.set(key, parts);
      for (const ref of refs) {
        const id = `${ref.gaugeId}|${ref.index}`;
        const part = parts.get(id) ?? { ...ref, padded: 0 };
        part.padded += grams / refs.length;
        parts.set(id, part);
      }
    }
    const line = lines.get(key);
    if (line) {
      line.grams += grams;
      line.firstDay = Math.min(line.firstDay, piece.dayIndex);
    } else
      lines.set(key, {
        key,
        hex: lower(color.hex),
        name: color.name,
        shade: color.shade,
        multipleVersions: color.multipleVersions,
        brandId: color.brandId,
        brandName: color.brandName,
        yarnId: color.yarnId,
        yarnName: color.yarnName,
        inCatalog: !!color.brandId && !!color.yarnId,
        grams,
        padded: 0,
        made: 0,
        firstDay: piece.dayIndex,
        parts: [],
      });
  }
  const list = [...lines.values()];
  for (const line of list) {
    line.padded = line.grams * (1 + YARN_MARGIN);
    line.made = (madeGrams.get(line.key) ?? 0) * (1 + YARN_MARGIN);
    const order = (id: string) => {
      const at = gaugeOrder.indexOf(id);
      return at < 0 ? gaugeOrder.length : at;
    };
    line.parts = [...(partGrams.get(line.key)?.values() ?? [])]
      .map((part) => ({ ...part, padded: part.padded * (1 + YARN_MARGIN) }))
      .sort((a, b) => order(a.gaugeId) - order(b.gaugeId) || a.index - b.index);
  }
  list.sort((a, b) => b.grams - a.grams);
  return {
    days,
    swatchSize: size,
    lines: list,
    total: list.reduce((sum, line) => sum + line.padded, 0),
  };
}

/** What one gauge color takes of its line, or undefined when the estimate didn't place any of it there */
export const partOf = (
  line: Pick<NeedLine, 'parts'>,
  gaugeId: string,
  index: number,
): NeedPart | undefined =>
  line.parts.find((part) => part.gaugeId === gaugeId && part.index === index);

/** Used in more than one gauge color, so a range's share isn't the whole */
export const isCombined = (line: Pick<NeedLine, 'parts'>) =>
  line.parts.length > 1;

/**
 * Where a combined colorway is used, as its Yarn Needed row says it: "Colors 3
 * and 7", or with several gauges "Temperature colors 3 and 7, Rain color 2".
 * Empty when it's in one gauge color (or none placed).
 */
export function usedIn(
  line: Pick<NeedLine, 'parts'>,
  gaugeName: (gaugeId: string) => string,
): string {
  if (!isCombined(line)) return '';
  const byGauge = new Map<string, number[]>();
  for (const part of line.parts)
    byGauge.set(part.gaugeId, [
      ...(byGauge.get(part.gaugeId) ?? []),
      part.index + 1,
    ]);
  const list = (numbers: number[]) =>
    numbers.length === 1
      ? `${numbers[0]}`
      : `${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`;
  const colors = (numbers: number[]) =>
    `${numbers.length === 1 ? 'color' : 'colors'} ${list(numbers)}`;
  if (byGauge.size === 1) {
    const words = colors([...byGauge.values()][0]);
    return words[0].toUpperCase() + words.slice(1);
  }
  return [...byGauge]
    .map(([id, numbers]) => `${gaugeName(id)} ${colors(numbers)}`)
    .join(', ');
}

/**
 * A figure rounded up to what's worth saying: 5 g, or a tenth of an ounce.
 * Up, so a shortfall is never understated.
 */
export function roundUpWeight(grams: number, units: YarnUnits): number {
  if (!(grams > 0)) return 0;
  const unit = units.weight;
  const step = unit === 'oz' ? 0.1 : 5;
  const value = gramsTo(grams, unit);
  // A hair under a step (floating point) isn't a step more
  const rounded = Math.ceil(value / step - 1e-9) * step;
  return unit === 'oz' ? rounded * (grams / value) : rounded;
}

/** "180 g": what a colorway needs, rounded up (the PDF's Yarn column; the gauge's note says it has 10% extra) */
export const formatNeededFigure = (padded: number, units: YarnUnits): string =>
  formatWeight(roundUpWeight(padded, units), units);

/** What's still to make of a line: its figure less what the days made took */
export const toMake = (line: Pick<NeedLine, 'padded' | 'made'>): number =>
  Math.max(0, line.padded - (line.made ?? 0));

/**
 * Against what My Stash holds (null: not in it, or no amount known): how much
 * short, by the figure shown (null when it covers it or the amount isn't known).
 * `padded` is what's still to make (`toMake`), My Stash holding what's left.
 */
export function shortBy(
  padded: number,
  inStash: number | null,
  units: YarnUnits,
): number | null {
  if (inStash === null) return null;
  const short = roundUpWeight(padded, units) - inStash;
  // Under a gram (or a tenth of an ounce) is rounding, not short
  return short > (units.weight === 'oz' ? 2.8 : 0.99)
    ? roundUpWeight(short, units)
    : null;
}

/** The hash part for the estimate (`&y=<tenths of a gram>-<units>`), or '' when there isn't one */
export function yarnHashPart(measure: YarnMeasure | null | undefined): string {
  if (!measure || !(measure.grams > 0)) return '';
  const units = measure.units;
  if (!Number.isInteger(units) || units < 1 || units > MAX_YARN_SWATCH_UNITS)
    return '';
  const tenths = Math.round(Math.min(measure.grams, MAX_YARN_SWATCH) * 10);
  return tenths > 0 ? `&${YARN_HASH_KEY}=${tenths}-${units}` : '';
}

/**
 * The estimate in a hash's `y` value, or undefined unless it is exactly
 * `<tenths of a gram>-<units>`: whole positive numbers, no more than 10,000 g
 */
export function parseYarnHash(
  value: string | undefined,
): YarnMeasure | undefined {
  const match = value ? /^(\d{1,6})-(\d{1,5})$/.exec(value) : null;
  if (!match) return undefined;
  const tenths = +match[1];
  const units = +match[2];
  if (tenths < 1 || tenths > MAX_YARN_SWATCH * 10 || units < 1)
    return undefined;
  return { grams: tenths / 10, units };
}

/** The same measurement (for settings that change as one) */
export const sameMeasure = (
  a: YarnMeasure | undefined,
  b: YarnMeasure | undefined,
) => a?.grams === b?.grams && a?.units === b?.units;

/** Skeins to one decimal, rounded up so it's never less than needed: "1.8 skeins", "1 skein" */
export function formatSkeins(skeins: number): string {
  const tenths = Math.ceil(skeins * 10 - 1e-9) / 10;
  return `${tenths.toLocaleString(undefined, { maximumFractionDigits: 1 })} ${tenths === 1 ? 'skein' : 'skeins'}`;
}

/**
 * A colorway's need in detail, for its page in Yarn Needed, from the amount
 * and skein size as they stand (typed, not yet saved, too): the skeins the
 * need makes (by the skein's weight: its own, the person's for the yarn, else
 * the catalog's default; null when none is known), and, when My Stash holds an
 * amount that's less than what's still to make (the need less what the days
 * made took: My Stash holds what's left), what's still needed, in weight and
 * skeins; and the parts of its bar. `fields` null: not in My Stash.
 */
export function colorwayNeed({
  padded,
  made = 0,
  units,
  fields,
  yarn,
  own,
}: {
  padded: number;
  /** Of `padded`, what the days already made took */
  made?: number;
  units: YarnUnits;
  fields: StashAmountFields | null;
  yarn?: { skein?: Skein } | null;
  own?: YarnSkeinSize | null;
}): {
  /** "1.8 skeins", or null with no skein weight known */
  skeins: string | null;
  /** Whether My Stash has an amount for it */
  hasAmount: boolean;
  /** What's still needed ("80 g", shown as about that), or null when it has enough or no amount */
  stillNeed: string | null;
  stillNeedSkeins: string | null;
  /** Grams the days made took (0 with none made) */
  made: number;
  /** Grams My Stash holds, or null when it has no amount */
  have: number | null;
  /** Grams still to make */
  toMake: number;
  /** My Stash's amount (with what's made) covers the rest */
  enough: boolean;
} {
  const skeinGrams = skeinSizeFor(fields ?? {}, yarn, own).grams;
  const skeinsOf = (grams: number) =>
    skeinGrams && skeinGrams > 0 ? formatSkeins(grams / skeinGrams) : null;
  const have = fields ? gramsInStash(fields, yarn, own) : null;
  const left = toMake({ padded, made });
  const short = shortBy(left, have, units);
  const hasAmount = typeof fields?.amount === 'number' && !!fields.amountUnit;
  return {
    skeins: skeinsOf(roundUpWeight(padded, units)),
    hasAmount,
    stillNeed: short === null ? null : formatNeededFigure(short, units),
    stillNeedSkeins: short === null ? null : skeinsOf(short),
    made: Math.min(Math.max(0, made), padded),
    have,
    toMake: left,
    enough: hasAmount && have !== null && short === null,
  };
}

/**
 * A colorway's bar in Yarn Needed, as fractions of its need: what's made, then
 * what My Stash holds (up to what's left to make), then what's short. Null when
 * there's nothing to draw: no Progress on the project (`started`), nothing of
 * this colorway made, and no amount in My Stash.
 */
export function needBar({
  padded,
  made,
  have,
  started = false,
}: {
  padded: number;
  made: number;
  have: number | null;
  /** The project has days made (of any color): every line gets a bar, so they line up */
  started?: boolean;
}): { made: number; stash: number; short: number } | null {
  if (!(padded > 0) || (!started && !(made > 0) && have === null)) return null;
  const madePart = Math.min(1, Math.max(0, made) / padded);
  const stashPart = Math.min(1 - madePart, Math.max(0, have ?? 0) / padded);
  return {
    made: madePart,
    stash: stashPart,
    short: have === null ? 0 : Math.max(0, 1 - madePart - stashPart),
  };
}
