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
  formatNeeded,
  needKey,
  parseYarnHash,
  roundUpWeight,
  shortBy,
  suggestTestDay,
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

const line = (result: ReturnType<typeof yarnNeeded>, key: string) =>
  result?.lines.find((l) => l.key === key);

describe('yarnNeeded', () => {
  it('totals days times the average, with 10% on top', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0000', '#0000ff', '#0000ff']),
      gramsPerDay: 10,
      countedDays: 4,
      colors: [red, blue],
    });
    expect(result?.days).toBe(4);
    expect(line(result, needKey(red))?.grams).toBeCloseTo(20);
    expect(line(result, needKey(red))?.padded).toBeCloseTo(22);
    expect(result?.total).toBeCloseTo(44);
  });

  it('scales by size: a day twice as big takes twice the yarn, the total staying days × average', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: '#ff0000', size: 1 },
      { dayIndex: 1, hex: '#0000ff', size: 3 },
    ];
    const result = yarnNeeded({
      pieces,
      gramsPerDay: 20,
      countedDays: 2,
      colors: [red, blue],
    });
    expect(result?.meanSize).toBe(2);
    expect(line(result, needKey(red))?.grams).toBeCloseTo(10);
    expect(line(result, needKey(blue))?.grams).toBeCloseTo(30);
  });

  it('splits a day with several colors by share', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: '#ff0000', size: 1 },
      { dayIndex: 0, hex: '#0000ff', size: 3 },
    ];
    const result = yarnNeeded({
      pieces,
      gramsPerDay: 40,
      countedDays: 1,
      colors: [red, blue],
    });
    expect(line(result, needKey(red))?.grams).toBeCloseTo(10);
    expect(line(result, needKey(blue))?.grams).toBeCloseTo(30);
  });

  it('adds one colorway used in several gauges (same brand, yarn and name) into one line', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0001', '#0000ff']),
      gramsPerDay: 10,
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
      gramsPerDay: 10,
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
      gramsPerDay: 10,
      countedDays: 1,
      colors: [{ hex: '#FF0000' }, red],
    });
    expect(result?.lines[0].key).toBe(needKey(red));
  });

  it('counts only the days so far', () => {
    const result = yarnNeeded({
      pieces: equalDays(['#ff0000', '#ff0000', '#ff0000', '#ff0000']),
      gramsPerDay: 10,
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
      gramsPerDay: 10,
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
    expect(yarnNeeded({ ...args, gramsPerDay: undefined })).toBeNull();
    expect(yarnNeeded({ ...args, gramsPerDay: 0 })).toBeNull();
    expect(yarnNeeded({ ...args, gramsPerDay: 5, pieces: [] })).toBeNull();
    expect(yarnNeeded({ ...args, gramsPerDay: 5, countedDays: 0 })).toBeNull();
  });

  it('ignores pieces with no size and a bad day', () => {
    const result = yarnNeeded({
      pieces: [
        { dayIndex: 0, hex: '#ff0000', size: 1 },
        { dayIndex: -1, hex: '#ff0000', size: 1 },
        { dayIndex: 0, hex: '#ff0000', size: 0 },
        { dayIndex: 0.5, hex: '#ff0000', size: 1 },
      ],
      gramsPerDay: 10,
      countedDays: 1,
      colors: [red],
    });
    expect(result?.lines[0].grams).toBeCloseTo(10);
  });
});

describe('suggestTestDay', () => {
  it('picks the day closest to the mean size', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: 'a', size: 1 },
      { dayIndex: 1, hex: 'a', size: 5 },
      { dayIndex: 2, hex: 'a', size: 6 },
    ];
    // mean 4: day 1 (5) is closest
    expect(suggestTestDay(pieces, 3)).toEqual({ dayIndex: 1, colors: 1 });
  });

  it('takes the first day when all are equal, and counts its colors', () => {
    const pieces: YarnPiece[] = [
      { dayIndex: 0, hex: 'a', size: 1 },
      { dayIndex: 0, hex: 'B', size: 1 },
      { dayIndex: 1, hex: 'a', size: 1 },
      { dayIndex: 1, hex: 'b', size: 1 },
    ];
    expect(suggestTestDay(pieces, 2)).toEqual({ dayIndex: 0, colors: 2 });
  });

  it('only looks at the days so far, and is null with none', () => {
    const pieces = equalDays(['a', 'a']);
    expect(suggestTestDay(pieces, 0)).toBeNull();
    expect(suggestTestDay([], 5)).toBeNull();
  });
});

describe('weights', () => {
  it('rounds up to 5 g, or a tenth of an ounce', () => {
    expect(roundUpWeight(176.4, 'metric')).toBe(180);
    expect(roundUpWeight(180, 'metric')).toBe(180);
    expect(roundUpWeight(0, 'metric')).toBe(0);
    expect(formatNeeded(176.4, 'metric')).toBe('~180 g');
    expect(formatNeeded(28.3495 * 2, 'imperial')).toBe('~2 oz');
    expect(formatNeeded(28.3495 * 2.01, 'imperial')).toBe('~2.1 oz');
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
  it('writes tenths of a gram, and nothing when unset', () => {
    expect(yarnHashPart(12.34)).toBe('&y=123');
    expect(yarnHashPart(0.04)).toBe('');
    expect(yarnHashPart(undefined)).toBe('');
    expect(yarnHashPart(0)).toBe('');
    expect(yarnHashPart(1e9)).toBe('&y=100000');
  });

  it('reads only a whole positive number', () => {
    expect(parseYarnHash('123')).toBe(12.3);
    expect(parseYarnHash('0')).toBeUndefined();
    expect(parseYarnHash('-5')).toBeUndefined();
    expect(parseYarnHash('1.5')).toBeUndefined();
    expect(parseYarnHash('abc')).toBeUndefined();
    expect(parseYarnHash(undefined)).toBeUndefined();
  });
});
