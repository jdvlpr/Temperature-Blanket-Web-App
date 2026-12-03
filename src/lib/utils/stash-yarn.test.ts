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

import { describe, expect, it, vi } from 'vitest';
import type { StashColorway, StashYarn } from '#lib/storage/stash.svelte.js';
import { sortStashYarns } from '#lib/storage/stash.svelte.js';
import {
  hasNoAmount,
  sortStashColorways,
  stashYarnGrams,
  stashYarnSummary,
} from './stash-yarn';

vi.mock('$app/env', () => ({ browser: false, dev: true, version: '1.0.0' }));

const colorway = (
  name: string,
  hex: string,
  addedAt: number,
  amount: Partial<StashColorway> = {},
): StashColorway => ({
  entryId: name,
  brandId: 'b',
  yarnId: 'y',
  name,
  hex,
  addedAt,
  listed: false,
  colorway: null,
  unavailable: false,
  amount: null,
  amountUnit: null,
  skeinGrams: null,
  skeinYards: null,
  skeinWeightUnit: null,
  skeinLengthUnit: null,
  ...amount,
});

const yarn = (yarnName: string, colorways: StashColorway[]): StashYarn => ({
  brandId: 'b',
  brandName: 'Brand',
  yarnId: yarnName,
  yarnName,
  addedAt: Math.max(0, ...colorways.map((c) => c.addedAt)),
  colorways,
});

// A to Z, as My Stash gives them
const blue = colorway('Blue', '#0000ff', 3, { amount: 50, amountUnit: 'g' });
const red = colorway('Red', '#ff0000', 1, {
  amount: 2,
  amountUnit: 'skeins',
  skeinGrams: 100,
});
const yellow = colorway('Yellow', '#ffff00', 2);

describe('sortStashColorways', () => {
  const all = [blue, red, yellow];
  const names = (list: StashColorway[]) => list.map((c) => c.name);
  it('keeps the A to Z order for Name', () => {
    expect(names(sortStashColorways(all, 'name', undefined))).toEqual([
      'Blue',
      'Red',
      'Yellow',
    ]);
  });
  it('puts the newest first for Recently Added', () => {
    expect(names(sortStashColorways(all, 'recent', undefined))).toEqual([
      'Blue',
      'Yellow',
      'Red',
    ]);
  });
  it('puts the most grams first and no amount last for Most Yarn', () => {
    expect(names(sortStashColorways(all, 'amount', undefined))).toEqual([
      'Red',
      'Blue',
      'Yellow',
    ]);
  });
  it('goes in rainbow order for Color', () => {
    expect(names(sortStashColorways(all, 'color', undefined))).toEqual([
      'Red',
      'Yellow',
      'Blue',
    ]);
  });
});

describe('stash yarn sorts', () => {
  const a = yarn('A', [yellow]);
  const b = yarn('B', [blue, yellow]);
  const c = yarn('C', [red]);
  const ids = (list: StashYarn[]) => list.map((y) => y.yarnId);
  it('puts the most colorways first, ties by name', () => {
    expect(ids(sortStashYarns([c, a, b], 'colorways'))).toEqual([
      'B',
      'A',
      'C',
    ]);
  });
  it('puts the most grams first and yarn with no amount last', () => {
    expect(
      ids(
        sortStashYarns([a, b, c], 'amount', (y) =>
          stashYarnGrams(y, undefined),
        ),
      ),
    ).toEqual(['C', 'B', 'A']);
  });
  it('adds up only the colorways that can be turned to grams', () => {
    expect(stashYarnGrams(b, undefined)).toBe(50);
    expect(stashYarnGrams(a, undefined)).toBeNull();
  });
  it('knows a colorway with no amount', () => {
    expect(hasNoAmount(yellow)).toBe(true);
    expect(hasNoAmount(blue)).toBe(false);
    expect(hasNoAmount({ amount: 0, amountUnit: 'g' })).toBe(false);
  });
});

describe('stashYarnSummary', () => {
  it('names the weight, the colorways and ones no longer listed', () => {
    expect(
      stashYarnSummary({ weightName: 'Worsted', colorways: 6, notListed: 0 }),
    ).toBe('Worsted · 6 colorways');
    expect(
      stashYarnSummary({ weightName: 'Worsted', colorways: 1, notListed: 1 }),
    ).toBe('Worsted · 1 colorway · 1 no longer listed');
  });
  it('leaves out an unknown weight', () => {
    expect(stashYarnSummary({ colorways: 2, notListed: 0 })).toBe(
      '2 colorways',
    );
  });
});
