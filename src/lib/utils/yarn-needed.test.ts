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
  formatNeededFigure,
  isCombined,
  needBar,
  partOf,
  usedIn,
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
import type { YarnUnits } from '#lib/stash/amounts.js';

const METRIC: YarnUnits = { weight: 'g', length: 'm' };
const IMPERIAL: YarnUnits = { weight: 'oz', length: 'yd' };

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
  it("counts each line's yarn for the days made, with the margin", () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#0000ff', '#ff0000', '#ff0000']),
      measure: swatch(10),
      countedDays: 4,
      colors: [red, blue],
      madeDays: 2,
    });
    expect(line(result, needKey(red))?.made).toBeCloseTo(11);
    expect(line(result, needKey(blue))?.made).toBeCloseTo(11);
    const none = yarnNeeded({
      pieces: equalDays(['#ff0000']),
      measure: swatch(10),
      countedDays: 1,
      colors: [red],
    });
    expect(line(none, needKey(red))?.made).toBe(0);
  });

  it('splits a colorway by the gauge colors that drew it, in gauge order', () => {
    // Days 0, 2: temp color 3; day 1: temp color 7; day 3: rain color 2 and temp color 7 at once
    const refs: Record<number, { gaugeId: string; index: number }[]> = {
      0: [{ gaugeId: 'temp', index: 2 }],
      1: [{ gaugeId: 'temp', index: 6 }],
      2: [{ gaugeId: 'temp', index: 2 }],
      3: [
        { gaugeId: 'prcp', index: 1 },
        { gaugeId: 'temp', index: 6 },
      ],
    };
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0000', '#ff0000', '#ff0000']),
      measure: swatch(10),
      countedDays: 4,
      colors: [red],
      rangesAt: (day) => refs[day] ?? [],
      gaugeOrder: ['temp', 'prcp'],
    });
    const red_ = line(result, needKey(red))!;
    expect(red_.parts.map((p) => `${p.gaugeId}${p.index}`)).toEqual([
      'temp2',
      'temp6',
      'prcp1',
    ]);
    expect(partOf(red_, 'temp', 2)?.padded).toBeCloseTo(22);
    expect(partOf(red_, 'temp', 6)?.padded).toBeCloseTo(16.5);
    expect(partOf(red_, 'prcp', 1)?.padded).toBeCloseTo(5.5);
    const sum = red_.parts.reduce((a, p) => a + p.padded, 0);
    expect(sum).toBeCloseTo(red_.padded);
    expect(isCombined(red_)).toBe(true);
    const names: Record<string, string> = { temp: 'Temperature', prcp: 'Rain' };
    expect(usedIn(red_, (id) => names[id])).toBe(
      'Temperature colors 3 and 7, Rain color 2',
    );
  });

  it('says nothing about where a colorway in one gauge color is used', () => {
    const one = { parts: [{ gaugeId: 'temp', index: 0, padded: 5 }] };
    expect(isCombined(one)).toBe(false);
    expect(usedIn(one, () => 'Temperature')).toBe('');
    const two = {
      parts: [
        { gaugeId: 'temp', index: 0, padded: 5 },
        { gaugeId: 'temp', index: 2, padded: 5 },
        { gaugeId: 'temp', index: 4, padded: 5 },
      ],
    };
    expect(usedIn(two, () => 'Temperature')).toBe('Colors 1, 3 and 5');
  });

  it("keeps each line's first day", () => {
    const result = yarnNeeded({
      pieces: equalDays(['#0000ff', '#0000ff', '#ff0000', '#ff0000']),
      measure: swatch(10),
      countedDays: 4,
      colors: [red, blue],
    });
    expect(line(result, needKey(blue))?.firstDay).toBe(0);
    expect(line(result, needKey(red))?.firstDay).toBe(2);
  });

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

  it('adds one colorway used in several gauges into one line', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0000', '#0000ff']),
      measure: swatch(10),
      countedDays: 3,
      // The same colorway twice, as in two gauges
      colors: [red, { ...red, hex: '#FF0000' }, blue],
    });
    expect(result?.lines).toHaveLength(2);
    expect(line(result, needKey(red))?.grams).toBeCloseTo(20);
  });

  it('keeps two colorways with one name apart, each with its shade number', () => {
    const violet25 = { ...red, name: 'Violet', shade: '25' };
    const violet09 = { ...violet25, hex: '#ca4a86', shade: '09' };
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ca4a86', '#ca4a86']),
      measure: swatch(10),
      countedDays: 3,
      colors: [violet25, violet09],
    });
    expect(result?.lines.map((l) => [l.name, l.shade, l.hex])).toEqual([
      ['Violet', '09', '#ca4a86'],
      ['Violet', '25', '#ff0000'],
    ]);
    expect(line(result, needKey(violet25))?.grams).toBeCloseTo(10);
  });

  it('adds the versions of a colorway with Multiple Versions into one line', () => {
    const plum = { ...red, name: 'Plum', multipleVersions: true };
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#78194f']),
      measure: swatch(10),
      countedDays: 2,
      colors: [plum, { ...plum, hex: '#78194f' }],
    });
    expect(result?.lines).toHaveLength(1);
    expect(result?.lines[0].grams).toBeCloseTo(20);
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
    expect(roundUpWeight(176.4, METRIC)).toBe(180);
    expect(roundUpWeight(180, METRIC)).toBe(180);
    expect(roundUpWeight(0, METRIC)).toBe(0);
    expect(formatNeededFigure(176.4, METRIC)).toBe('180 g');
    expect(formatNeededFigure(28.3495 * 2, IMPERIAL)).toBe('2 oz');
    expect(formatNeededFigure(28.3495 * 2.01, IMPERIAL)).toBe('2.1 oz');
  });

  it('is short by the figure shown less what is in My Stash, or not short', () => {
    expect(shortBy(220, 180, METRIC)).toBe(40);
    expect(shortBy(220, 220, METRIC)).toBeNull();
    expect(shortBy(220, 300, METRIC)).toBeNull();
    // Not in My Stash, or no amount: nothing to compare
    expect(shortBy(220, null, METRIC)).toBeNull();
    // The figure shown is rounded up (to 225 g), so 220 g in My Stash is short by 5 g
    expect(shortBy(221, 220, METRIC)).toBe(5);
    // Under a gram is rounding, not short
    expect(shortBy(220, 219.5, METRIC)).toBeNull();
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
      units: METRIC,
      fields: { amount: 1, amountUnit: 'skeins' },
      yarn,
    });
    expect(need.skeins).toBe('1.8 skeins');
    expect(need.hasAmount).toBe(true);
    expect(need.stillNeed).toBe('80 g');
    expect(need.stillNeedSkeins).toBe('0.8 skeins');
  });
  it('says nothing more when My Stash has enough, or no amount', () => {
    const enough = colorwayNeed({
      padded: 178,
      units: METRIC,
      fields: { amount: 2, amountUnit: 'skeins' },
      yarn,
    });
    expect(enough.stillNeed).toBeNull();
    const none = colorwayNeed({
      padded: 178,
      units: METRIC,
      fields: null,
      yarn,
    });
    expect(none.hasAmount).toBe(false);
    expect(none.stillNeed).toBeNull();
  });
  it("takes what's made off before comparing with My Stash (what's left)", () => {
    const need = colorwayNeed({
      padded: 178,
      made: 60,
      units: METRIC,
      fields: { amount: 80, amountUnit: 'g' },
      yarn,
    });
    // 180 shown, 60 made, 80 left: 40 to get
    expect(need.stillNeed).toBe('40 g');
    expect(need.made).toBe(60);
    expect(need.toMake).toBeCloseTo(118);
    expect(need.enough).toBe(false);
    const enough = colorwayNeed({
      padded: 178,
      made: 100,
      units: METRIC,
      fields: { amount: 80, amountUnit: 'g' },
      yarn,
    });
    expect(enough.stillNeed).toBeNull();
    expect(enough.enough).toBe(true);
  });
  it('uses a typed skein size, and has no skeins with none known', () => {
    expect(
      colorwayNeed({
        padded: 178,
        units: METRIC,
        fields: { skeinGrams: 50 },
        yarn,
      }).skeins,
    ).toBe('3.6 skeins');
    expect(
      colorwayNeed({ padded: 178, units: METRIC, fields: null }).skeins,
    ).toBeNull();
  });
});

describe('needBar', () => {
  it('splits the need into made, in My Stash and short', () => {
    const bar = needBar({ padded: 200, made: 50, have: 100 });
    expect(bar?.made).toBeCloseTo(0.25);
    expect(bar?.stash).toBeCloseTo(0.5);
    expect(bar?.short).toBeCloseTo(0.25);
  });
  it('caps My Stash at what is left to make', () => {
    const bar = needBar({ padded: 200, made: 150, have: 500 });
    expect(bar?.stash).toBeCloseTo(0.25);
    expect(bar?.short).toBe(0);
  });
  it('has no short part with no amount, and no bar with nothing made or held', () => {
    expect(needBar({ padded: 200, made: 50, have: null })?.short).toBe(0);
    expect(needBar({ padded: 200, made: 0, have: null })).toBeNull();
    expect(
      needBar({ padded: 200, made: 0, have: null, started: true })?.made,
    ).toBe(0);
  });
});
