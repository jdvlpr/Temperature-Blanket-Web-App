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

import { describe, expect, it } from 'vitest';
import {
  colorwayNeed,
  formatSkeins,
  formatNeeded,
  needKey,
  parseYarnHash,
  sameMeasure,
  roundUpWeight,
  shortBy,
  suggestSwatchUnits,
  swatchSize,
  yarnHashPart,
  yarnNeeded,
  type YarnPiece,
} from './yarn-needed';

const red = {
  hex: '#ff0000',
  name: 'Cherry',
  brandId: 'brand',
  brandName: 'Brand',
  yarnId: 'yarn',
  yarnName: 'Yarn',
};
const blue = { ...red, hex: '#0000ff', name: 'Sky' };
const custom = { hex: '#00ff00' };

/** One piece a day, each of size 1 */
const equalDays = (hexes: string[]): YarnPiece[] =>
  hexes.map((hex, dayIndex) => ({ dayIndex, hex, size: 1 }));

/** A swatch of the first `units` units weighing `grams` */
const swatch = (grams: number, units = 1) => ({ grams, units });

const line = (result: ReturnType<typeof yarnNeeded>, key: string) =>
  result?.lines.find((l) => l.key === key);

describe('yarnNeeded', () => {
  it('totals days times the swatch weight, with 10% on top', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0000', '#0000ff', '#0000ff']),
      measure: swatch(10),
      countedDays: 4,
      colors: [red, blue],
    });
    expect(result?.days).toBe(4);
    expect(line(result, needKey(red))?.grams).toBeCloseTo(20);
    expect(line(result, needKey(red))?.padded).toBeCloseTo(22);
    expect(result?.total).toBeCloseTo(44);
  });

  it('scales by size: a day three times the swatch day takes three times its yarn', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: '#ff0000', size: 1 },
      { dayIndex: 1, hex: '#0000ff', size: 3 },
    ];
    const result = yarnNeeded({
      pieces,
      measure: swatch(20),
      countedDays: 2,
      colors: [red, blue],
    });
    expect(result?.swatchSize).toBe(1);
    expect(line(result, needKey(red))?.grams).toBeCloseTo(20);
    expect(line(result, needKey(blue))?.grams).toBeCloseTo(60);
  });

  it('scales a swatch of several rounds by the size of its first rounds, not an average', () => {
    // Rounds growing 1, 8, 16, 24 (a square's rounds); the first two weigh 18 g
    const pieces: YarnPiece[] = [1, 8, 16, 24].map((size, dayIndex) => ({
      dayIndex,
      hex: '#ff0000',
      size,
    }));
    const result = yarnNeeded({
      pieces,
      measure: swatch(18, 2),
      countedDays: 4,
      colors: [red],
    });
    expect(result?.swatchSize).toBe(9);
    // 2 g a stitch: all 49 stitches of the four rounds
    expect(line(result, needKey(red))?.grams).toBeCloseTo(98);
  });

  it('scales rows of varying length by the first rows', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: '#ff0000', size: 100 },
      { dayIndex: 1, hex: '#0000ff', size: 300 },
      { dayIndex: 2, hex: '#ff0000', size: 200 },
    ];
    const result = yarnNeeded({
      pieces,
      measure: swatch(5, 1),
      countedDays: 3,
      colors: [red, blue],
    });
    // 5 g for the first 100 stitches
    expect(line(result, needKey(red))?.grams).toBeCloseTo(15);
    expect(line(result, needKey(blue))?.grams).toBeCloseTo(15);
  });

  it('measures a swatch of several colors in a day as a whole', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: '#ff0000', size: 1 },
      { dayIndex: 0, hex: '#0000ff', size: 1 },
      { dayIndex: 1, hex: '#ff0000', size: 1 },
      { dayIndex: 1, hex: '#0000ff', size: 1 },
    ];
    const result = yarnNeeded({
      pieces,
      measure: swatch(10),
      countedDays: 2,
      colors: [red, blue],
    });
    // 10 g for 2 stitches: 5 g a stitch
    expect(line(result, needKey(red))?.grams).toBeCloseTo(10);
    expect(line(result, needKey(blue))?.grams).toBeCloseTo(10);
  });

  it('splits a day with several colors by share', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: '#ff0000', size: 1 },
      { dayIndex: 0, hex: '#0000ff', size: 3 },
    ];
    const result = yarnNeeded({
      pieces,
      measure: swatch(40),
      countedDays: 1,
      colors: [red, blue],
    });
    expect(line(result, needKey(red))?.grams).toBeCloseTo(10);
    expect(line(result, needKey(blue))?.grams).toBeCloseTo(30);
  });

  it('adds one colorway used in several gauges (same brand, yarn and name) into one line', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0001', '#0000ff']),
      measure: swatch(10),
      countedDays: 3,
      // The same colorway twice, as in two gauges, one with a slightly different hex
      colors: [red, { ...red, hex: '#ff0001' }, blue],
    });
    expect(result?.lines).toHaveLength(2);
    expect(line(result, needKey(red))?.grams).toBeCloseTo(20);
  });

  it('gives a custom hex its own line, not in the catalog', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#00ff00', '#ff0000']),
      measure: swatch(10),
      countedDays: 2,
      colors: [custom, red],
    });
    const own = line(result, 'hex|#00ff00');
    expect(own?.inCatalog).toBe(false);
    expect(own?.grams).toBeCloseTo(10);
    expect(line(result, needKey(red))?.inCatalog).toBe(true);
  });

  it('prefers a color with a yarn when a hex is both', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000']),
      measure: swatch(10),
      countedDays: 1,
      colors: [{ hex: '#FF0000' }, red],
    });
    expect(result?.lines[0].key).toBe(needKey(red));
  });

  it('counts only the days so far', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0000', '#ff0000', '#ff0000']),
      measure: swatch(10),
      countedDays: 3,
      colors: [red],
    });
    expect(result?.days).toBe(3);
    expect(result?.lines[0].grams).toBeCloseTo(30);
  });

  it('leaves out a color no gauge has but keeps its size in the day', () => {
    const result = yarnNeeded({
      pieces: [
        { dayIndex: 0, hex: '#ff0000', size: 1 },
        { dayIndex: 0, hex: '#ffffff', size: 1 },
      ],
      measure: swatch(10),
      countedDays: 1,
      colors: [red],
    });
    expect(result?.lines).toHaveLength(1);
    expect(result?.lines[0].grams).toBeCloseTo(5);
  });

  it('is null with no estimate, no pieces, or no days', () => {
    const args = {
      pieces: equalDays(['#ff0000']),
      countedDays: 1,
      colors: [red],
    };
    expect(yarnNeeded({ ...args, measure: undefined })).toBeNull();
    expect(yarnNeeded({ ...args, measure: swatch(0) })).toBeNull();
    expect(yarnNeeded({ ...args, measure: swatch(5), pieces: [] })).toBeNull();
    expect(
      yarnNeeded({ ...args, measure: swatch(5), countedDays: 0 }),
    ).toBeNull();
  });

  it('ignores pieces with no size and a bad day', () => {
    const result = yarnNeeded({
      pieces: [
        { dayIndex: 0, hex: '#ff0000', size: 1 },
        { dayIndex: -1, hex: '#ff0000', size: 1 },
        { dayIndex: 0, hex: '#ff0000', size: 0 },
        { dayIndex: 0.5, hex: '#ff0000', size: 1 },
      ],
      measure: swatch(10),
      countedDays: 1,
      colors: [red],
    });
    expect(result?.lines[0].grams).toBeCloseTo(10);
  });
});

describe('suggestSwatchUnits', () => {
  it('is 1 when the units are all the same size', () => {
    expect(suggestSwatchUnits(equalDays(['a', 'a', 'a']), 3)).toBe(1);
  });

  it('is the fewest first rounds that reach the mean round when they grow', () => {
    // 1, 8, 16, 24: mean 12.25; 1 + 8 = 9 is short, 1 + 8 + 16 = 25 reaches it
    const pieces: YarnPiece[] = [1, 8, 16, 24].map((size, dayIndex) => ({
      dayIndex,
      hex: 'a',
      size,
    }));
    expect(suggestSwatchUnits(pieces, 4)).toBe(3);
  });

  it('is 1 when the first unit is already as big as the mean (rows of varying length)', () => {
    const pieces: YarnPiece[] = [300, 100, 200].map((size, dayIndex) => ({
      dayIndex,
      hex: 'a',
      size,
    }));
    expect(suggestSwatchUnits(pieces, 3)).toBe(1);
    // A short first row takes a second: 100 + 300 reaches the mean of 200
    expect(
      suggestSwatchUnits(
        [100, 300, 200].map((size, dayIndex) => ({ dayIndex, hex: 'a', size })),
        3,
      ),
    ).toBe(2);
  });

  it('adds the colors of a day together', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: 'a', size: 1 },
      { dayIndex: 0, hex: 'b', size: 1 },
      { dayIndex: 1, hex: 'a', size: 1 },
      { dayIndex: 1, hex: 'b', size: 1 },
    ];
    expect(suggestSwatchUnits(pieces, 2)).toBe(1);
    expect(swatchSize(pieces, 1)).toBe(2);
    expect(swatchSize(pieces, 2)).toBe(4);
  });

  it('only looks at the days so far, and is 1 with none', () => {
    expect(suggestSwatchUnits(equalDays(['a', 'a']), 0)).toBe(1);
    expect(suggestSwatchUnits([], 5)).toBe(1);
  });
});

describe('weights', () => {
  it('rounds up to 5 g, or a tenth of an ounce', () => {
    expect(roundUpWeight(176.4, 'metric')).toBe(180);
    expect(roundUpWeight(180, 'metric')).toBe(180);
    expect(roundUpWeight(0, 'metric')).toBe(0);
    expect(formatNeeded(176.4, 'metric')).toBe('about 180 g');
    expect(formatNeeded(28.3495 * 2, 'imperial')).toBe('about 2 oz');
    expect(formatNeeded(28.3495 * 2.01, 'imperial')).toBe('about 2.1 oz');
  });

  it('is short by the figure shown less what is in My Stash, or not short', () => {
    expect(shortBy(220, 180, 'metric')).toBe(40);
    expect(shortBy(220, 220, 'metric')).toBeNull();
    expect(shortBy(220, 300, 'metric')).toBeNull();
    // Not in My Stash, or no amount: nothing to compare
    expect(shortBy(220, null, 'metric')).toBeNull();
    // The figure shown is rounded up (to 225 g), so 220 g in My Stash is short by 5 g
    expect(shortBy(221, 220, 'metric')).toBe(5);
    // Under a gram is rounding, not short
    expect(shortBy(220, 219.5, 'metric')).toBeNull();
  });
});

describe('the hash', () => {
  it('writes tenths of a gram and the units, and nothing when unset', () => {
    expect(yarnHashPart({ grams: 12.34, units: 1 })).toBe('&y=123-1');
    expect(yarnHashPart({ grams: 340, units: 92 })).toBe('&y=3400-92');
    expect(yarnHashPart({ grams: 0.04, units: 1 })).toBe('');
    expect(yarnHashPart(undefined)).toBe('');
    expect(yarnHashPart({ grams: 0, units: 1 })).toBe('');
    expect(yarnHashPart({ grams: 5, units: 0 })).toBe('');
    expect(yarnHashPart({ grams: 5, units: 1.5 })).toBe('');
    expect(yarnHashPart({ grams: 1e9, units: 3 })).toBe('&y=100000-3');
  });

  it('reads only exactly tenths-units, in range', () => {
    expect(parseYarnHash('123-1')).toEqual({ grams: 12.3, units: 1 });
    expect(parseYarnHash('100000-99999')).toEqual({
      grams: 10000,
      units: 99999,
    });
    expect(parseYarnHash('123')).toBeUndefined();
    expect(parseYarnHash('123-')).toBeUndefined();
    expect(parseYarnHash('-1')).toBeUndefined();
    expect(parseYarnHash('0-1')).toBeUndefined();
    expect(parseYarnHash('5-0')).toBeUndefined();
    expect(parseYarnHash('100001-1')).toBeUndefined();
    expect(parseYarnHash('1.5-1')).toBeUndefined();
    expect(parseYarnHash('5-1-2')).toBeUndefined();
    expect(parseYarnHash('abc')).toBeUndefined();
    expect(parseYarnHash(undefined)).toBeUndefined();
  });

  it('compares measurements', () => {
    expect(sameMeasure({ grams: 1, units: 2 }, { grams: 1, units: 2 })).toBe(
      true,
    );
    expect(sameMeasure({ grams: 1, units: 2 }, { grams: 1, units: 3 })).toBe(
      false,
    );
    expect(sameMeasure(undefined, undefined)).toBe(true);
    expect(sameMeasure({ grams: 1, units: 2 }, undefined)).toBe(false);
  });
});

describe('colorwayNeed', () => {
  const yarn = { skein: { grams: 100, yards: 200 } };
  it('gives skeins to one decimal, rounded up', () => {
    expect(formatSkeins(1.71)).toBe('1.8 skeins');
    expect(formatSkeins(1)).toBe('1 skein');
    expect(formatSkeins(0.5)).toBe('0.5 skeins');
  });
  it('says what is still needed when My Stash holds less', () => {
    const need = colorwayNeed({
      padded: 178,
      units: 'metric',
      fields: { amount: 1, amountUnit: 'skeins' },
      yarn,
    });
    expect(need.skeins).toBe('1.8 skeins');
    expect(need.hasAmount).toBe(true);
    expect(need.stillNeed).toBe('about 80 g');
    expect(need.stillNeedSkeins).toBe('0.8 skeins');
  });
  it('says nothing more when My Stash has enough, or no amount', () => {
    const enough = colorwayNeed({
      padded: 178,
      units: 'metric',
      fields: { amount: 2, amountUnit: 'skeins' },
      yarn,
    });
    expect(enough.stillNeed).toBeNull();
    const none = colorwayNeed({
      padded: 178,
      units: 'metric',
      fields: null,
      yarn,
    });
    expect(none.hasAmount).toBe(false);
    expect(none.stillNeed).toBeNull();
  });
  it('uses a typed skein size, and has no skeins with none known', () => {
    expect(
      colorwayNeed({
        padded: 178,
        units: 'metric',
        fields: { skeinGrams: 50 },
        yarn,
      }).skeins,
    ).toBe('3.6 skeins');
    expect(
      colorwayNeed({ padded: 178, units: 'metric', fields: null }).skeins,
    ).toBeNull();
  });
});
