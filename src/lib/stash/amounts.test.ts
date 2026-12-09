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
  batchAmountSummary,
  formatAmount,
  formatInStash,
  formatLength,
  formatSkein,
  skeinUnitsFor,
  formatWeight,
  gramsInStash,
  skeinLineFor,
  skeinSizeFor,
  usesDefaultSkein,
  yarnUnitsFrom,
  type YarnUnits,
} from './amounts';
import type { YarnSkeinSize } from './skein-sizes';

const METRIC: YarnUnits = { weight: 'g', length: 'm' };
const IMPERIAL: YarnUnits = { weight: 'oz', length: 'yd' };

const yarn = { skein: { grams: 100, yards: 200 } };

describe('gramsInStash', () => {
  it('multiplies skeins by the colorway’s own skein weight, else the yarn’s', () => {
    expect(
      gramsInStash(
        { amount: 2.5, amountUnit: 'skeins', skeinGrams: 198 },
        yarn,
      ),
    ).toBeCloseTo(495);
    expect(gramsInStash({ amount: 2, amountUnit: 'skeins' }, yarn)).toBe(200);
    expect(
      gramsInStash({ amount: 2, amountUnit: 'skeins', skeinGrams: null }, yarn),
    ).toBe(200);
  });

  it('knows skeins with no skein weight anywhere as null', () => {
    expect(gramsInStash({ amount: 2, amountUnit: 'skeins' }, null)).toBeNull();
    expect(gramsInStash({ amount: 2, amountUnit: 'skeins' }, {})).toBeNull();
    // A length alone says nothing about weight
    expect(
      gramsInStash({ amount: 2, amountUnit: 'skeins', skeinYards: 300 }, {}),
    ).toBeNull();
  });

  it('takes grams as they are and converts ounces', () => {
    expect(gramsInStash({ amount: 150, amountUnit: 'g' }, yarn)).toBe(150);
    expect(gramsInStash({ amount: 2, amountUnit: 'oz' })).toBeCloseTo(56.699);
  });

  it('is null with no amount or no unit, and zero is an amount', () => {
    expect(gramsInStash({})).toBeNull();
    expect(gramsInStash({ amount: null, amountUnit: null }, yarn)).toBeNull();
    expect(gramsInStash({ amount: 5, amountUnit: null }, yarn)).toBeNull();
    expect(gramsInStash({ amount: 0, amountUnit: 'g' })).toBe(0);
  });
});

describe('lengths in stash', () => {
  it('takes yards to grams by the skein’s grams per yard', () => {
    // 100 g per 200 yd: 0.5 g a yard
    expect(gramsInStash({ amount: 400, amountUnit: 'yd' }, yarn)).toBeCloseTo(
      200,
    );
    expect(gramsInStash({ amount: 182.88, amountUnit: 'm' }, yarn)).toBeCloseTo(
      100,
    );
    expect(
      gramsInStash(
        { amount: 100, amountUnit: 'yd', skeinGrams: 50, skeinYards: 100 },
        yarn,
      ),
    ).toBeCloseTo(50);
    // Each part falls back on its own
    expect(
      gramsInStash({ amount: 100, amountUnit: 'yd', skeinGrams: 50 }, yarn),
    ).toBeCloseTo(25);
  });

  it('is null without both a skein weight and length', () => {
    expect(gramsInStash({ amount: 100, amountUnit: 'yd' }, null)).toBeNull();
    expect(
      gramsInStash({ amount: 100, amountUnit: 'm', skeinGrams: 100 }, {}),
    ).toBeNull();
    expect(
      gramsInStash({ amount: 100, amountUnit: 'm', skeinYards: 200 }, {}),
    ).toBeNull();
  });

  it('says a length as typed', () => {
    expect(formatAmount({ amount: 320, amountUnit: 'm' })).toBe('320 m');
    expect(formatAmount({ amount: 350, amountUnit: 'yd' })).toBe('350 yd');
  });
});

describe('usesDefaultSkein', () => {
  it('is true when skeins use the yarn’s skein weight', () => {
    expect(usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, yarn)).toBe(
      true,
    );
    // A length typed alone doesn't matter to skeins
    expect(
      usesDefaultSkein(
        { amount: 2, amountUnit: 'skeins', skeinGrams: 90 },
        yarn,
      ),
    ).toBe(false);
  });

  it('is true for m and yd when either part comes from the default', () => {
    expect(usesDefaultSkein({ amount: 300, amountUnit: 'm' }, yarn)).toBe(true);
    expect(
      usesDefaultSkein({ amount: 300, amountUnit: 'yd', skeinGrams: 90 }, yarn),
    ).toBe(true);
    expect(
      usesDefaultSkein(
        { amount: 300, amountUnit: 'yd', skeinGrams: 90, skeinYards: 180 },
        yarn,
      ),
    ).toBe(false);
  });

  it('is false for weights, no amount, no default or an unknown total', () => {
    expect(usesDefaultSkein({ amount: 100, amountUnit: 'g' }, yarn)).toBe(
      false,
    );
    expect(usesDefaultSkein({}, yarn)).toBe(false);
    expect(usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, null)).toBe(
      false,
    );
    expect(usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, {})).toBe(
      false,
    );
    // A length with only a weight known is not a total
    expect(
      usesDefaultSkein({ amount: 2, amountUnit: 'm', skeinGrams: 90 }, {}),
    ).toBe(false);
  });
});

describe('skeinSizeFor', () => {
  it('falls back part by part', () => {
    expect(skeinSizeFor({ skeinGrams: 50 }, yarn)).toEqual({
      grams: 50,
      yards: 200,
    });
    expect(skeinSizeFor({}, null)).toEqual({ grams: null, yards: null });
  });
});

describe('formatting', () => {
  it('says skeins as typed, singular for one', () => {
    expect(formatAmount({ amount: 2, amountUnit: 'skeins' })).toBe('2 skeins');
    expect(formatAmount({ amount: 1, amountUnit: 'skeins' })).toBe('1 skein');
    expect(formatAmount({ amount: 0.5, amountUnit: 'skeins' })).toBe(
      '0.5 skeins',
    );
    expect(formatAmount({ amount: 2.25, amountUnit: 'skeins' })).toBe(
      '2.25 skeins',
    );
  });

  it('shows a weight exactly as typed, whatever the units preference', () => {
    expect(formatAmount({ amount: 150, amountUnit: 'g' })).toBe('150 g');
    expect(formatAmount({ amount: 8, amountUnit: 'oz' })).toBe('8 oz');
    expect(formatAmount({ amount: 4.5, amountUnit: 'oz' })).toBe('4.5 oz');
    expect(formatAmount({})).toBeNull();
  });

  it('says the in My Stash figure as typed, with the preference weight in parentheses', () => {
    const oz = { amount: 8, amountUnit: 'oz' as const };
    const g = { amount: 200, amountUnit: 'g' as const };
    expect(formatInStash(oz, gramsInStash(oz), METRIC)).toBe('8 oz (227 g)');
    expect(formatInStash(g, 200, METRIC)).toBe('200 g');
    expect(formatInStash(g, 200, IMPERIAL)).toBe('200 g (7.1 oz)');
    expect(formatInStash(oz, gramsInStash(oz), IMPERIAL)).toBe('8 oz');
    const skeins = { amount: 2, amountUnit: 'skeins' as const };
    expect(formatInStash(skeins, gramsInStash(skeins, yarn), METRIC)).toBe(
      '2 skeins (200 g)',
    );
    expect(formatInStash(skeins, gramsInStash(skeins, yarn), IMPERIAL)).toBe(
      '2 skeins (7.1 oz)',
    );
    // No skein size: just what was typed
    expect(formatInStash(skeins, gramsInStash(skeins), METRIC)).toBe(
      '2 skeins',
    );
    expect(formatInStash({}, null, METRIC)).toBeNull();
  });

  it('shows skein sizes and lengths in the units preference', () => {
    expect(formatWeight(198.447, IMPERIAL)).toBe('7 oz');
    expect(formatLength(364, IMPERIAL)).toBe('364 yd');
    expect(formatLength(364, METRIC)).toBe('333 m');
    expect(formatSkein({ grams: 100, yards: 200 }, METRIC)).toBe(
      '100 g · 183 m',
    );
    expect(formatSkein({ grams: 198.447, yards: 364 }, IMPERIAL)).toBe(
      '7 oz · 364 yd',
    );
  });
});

describe('batchAmountSummary', () => {
  it('counts what is there and prefills only what every colorway shares', () => {
    const s = batchAmountSummary(
      [
        { amount: 2, amountUnit: 'skeins', skeinGrams: 100, skeinYards: 200 },
        { amount: 2, amountUnit: 'skeins', skeinGrams: 100, skeinYards: 210 },
        { amount: 150, amountUnit: 'g' },
        {},
      ],
      'amount',
    );
    expect(s).toMatchObject({ count: 4, have: 3 });
    expect(s.shared).toEqual({
      amount: null,
      amountUnit: null,
      skeinGrams: null,
      skeinYards: null,
      skeinWeightUnit: null,
      skeinLengthUnit: null,
    });
    const same = batchAmountSummary(
      [
        { amount: 2, amountUnit: 'skeins', skeinGrams: 100 },
        { amount: 2, amountUnit: 'skeins', skeinGrams: 100, skeinYards: null },
      ],
      'skein',
    );
    expect(same).toMatchObject({ count: 2, have: 2 });
    expect(same.shared).toEqual({
      amount: 2,
      amountUnit: 'skeins',
      skeinGrams: 100,
      skeinYards: null,
      skeinWeightUnit: null,
      skeinLengthUnit: null,
    });
  });

  it('shares remembered units only when every colorway has the same', () => {
    const same = batchAmountSummary(
      [
        { skeinGrams: 100, skeinWeightUnit: 'oz', skeinLengthUnit: 'm' },
        { skeinGrams: 90, skeinWeightUnit: 'oz', skeinLengthUnit: 'yd' },
      ],
      'skein',
    );
    expect(same.shared).toMatchObject({
      skeinWeightUnit: 'oz',
      skeinLengthUnit: null,
    });
  });
});

describe('skein size in remembered units', () => {
  it('says it in the units it was typed in, else the preference', () => {
    const skein = { grams: 100, yards: 210 };
    expect(formatSkein(skein, IMPERIAL)).toBe('3.5 oz · 210 yd');
    expect(formatSkein(skein, METRIC, { weight: 'g', length: 'm' })).toBe(
      '100 g · 192 m',
    );
    expect(
      formatSkein(
        skein,
        METRIC,
        skeinUnitsFor({ skeinLengthUnit: 'yd' }, METRIC),
      ),
    ).toBe('100 g · 210 yd');
    expect(skeinUnitsFor({}, IMPERIAL)).toEqual({
      weight: 'oz',
      length: 'yd',
    });
  });
});

describe('the person’s skein size for a yarn', () => {
  const mine: YarnSkeinSize = {
    grams: 50,
    yards: 105,
    weightUnit: 'g',
    lengthUnit: 'yd',
  };

  it('is looked up per part: colorway’s own, then the person’s, then the default', () => {
    expect(skeinSizeFor({}, yarn, mine)).toEqual({ grams: 50, yards: 105 });
    expect(skeinSizeFor({ skeinGrams: 90 }, yarn, mine)).toEqual({
      grams: 90,
      yards: 105,
    });
    expect(skeinSizeFor({}, yarn, { ...mine, yards: null })).toEqual({
      grams: 50,
      yards: 200,
    });
    expect(skeinSizeFor({}, yarn, null)).toEqual({ grams: 100, yards: 200 });
    expect(skeinSizeFor({}, null, mine)).toEqual({ grams: 50, yards: 105 });
    expect(skeinSizeFor({}, {}, null)).toEqual({ grams: null, yards: null });
  });

  it('works out grams from it, even for a yarn with no default', () => {
    expect(gramsInStash({ amount: 3, amountUnit: 'skeins' }, yarn, mine)).toBe(
      150,
    );
    expect(gramsInStash({ amount: 3, amountUnit: 'skeins' }, {}, mine)).toBe(
      150,
    );
    // 210 yd at 50 g per 105 yd
    expect(
      gramsInStash({ amount: 210, amountUnit: 'yd' }, {}, mine),
    ).toBeCloseTo(100);
    expect(
      gramsInStash(
        { amount: 3, amountUnit: 'skeins', skeinGrams: 80 },
        yarn,
        mine,
      ),
    ).toBe(240);
  });

  it('is not the default skein, so no note, unless the catalog fills a part', () => {
    expect(
      usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, yarn, mine),
    ).toBe(false);
    expect(usesDefaultSkein({ amount: 300, amountUnit: 'm' }, yarn, mine)).toBe(
      false,
    );
    // The person set only a weight: the length still comes from the catalog
    expect(
      usesDefaultSkein({ amount: 300, amountUnit: 'm' }, yarn, {
        ...mine,
        yards: null,
      }),
    ).toBe(true);
    expect(
      usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, yarn, {
        ...mine,
        grams: null,
      }),
    ).toBe(true);
    // No catalog default: nothing is filled by it
    expect(
      usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, {}, mine),
    ).toBe(false);
    expect(
      usesDefaultSkein({ amount: 2, amountUnit: 'skeins' }, yarn, null),
    ).toBe(true);
  });

  it('shows units own, then the person’s, then the units preference', () => {
    const own = { ...mine, weightUnit: 'oz', lengthUnit: 'm' } as const;
    expect(skeinUnitsFor({}, METRIC, own)).toEqual({
      weight: 'oz',
      length: 'm',
    });
    expect(skeinUnitsFor({ skeinWeightUnit: 'g' }, IMPERIAL, own)).toEqual({
      weight: 'g',
      length: 'm',
    });
    expect(skeinUnitsFor({}, IMPERIAL, null)).toEqual({
      weight: 'oz',
      length: 'yd',
    });
  });

  it('formats a size with a part missing', () => {
    expect(formatSkein({ grams: 50, yards: null }, METRIC)).toBe('50 g');
    expect(formatSkein({ grams: null, yards: 105 }, IMPERIAL)).toBe('105 yd');
    expect(formatSkein({ grams: null, yards: null }, METRIC)).toBe('');
    expect(
      formatSkein({ grams: 50, yards: 105 }, METRIC, {
        weight: 'oz',
        length: 'yd',
      }),
    ).toBe('1.8 oz · 105 yd');
  });
});

describe('skeinLineFor', () => {
  const mine: YarnSkeinSize = {
    grams: 50,
    yards: 105,
    weightUnit: 'oz',
    lengthUnit: 'm',
  };
  const skeins = { amount: 2, amountUnit: 'skeins' } as const;

  it('says the catalog default in the units preference, marked default', () => {
    expect(skeinLineFor(skeins, yarn, null, METRIC)).toEqual({
      text: '100 g · 183 m',
      source: 'default',
    });
    expect(skeinLineFor(skeins, yarn, null, IMPERIAL)).toEqual({
      text: '3.5 oz · 200 yd',
      source: 'default',
    });
  });

  it('says the person’s size in the units it was typed in, marked this yarn', () => {
    expect(skeinLineFor(skeins, yarn, mine, METRIC)).toEqual({
      text: '1.8 oz · 96 m',
      source: 'yarn',
    });
  });

  it('says the colorway’s own size in its own units, with nothing marked', () => {
    expect(
      skeinLineFor(
        {
          ...skeins,
          skeinGrams: 100,
          skeinYards: 200,
          skeinWeightUnit: 'g',
          skeinLengthUnit: 'yd',
        },
        yarn,
        mine,
        METRIC,
      ),
    ).toEqual({ text: '100 g · 200 yd', source: 'own' });
  });

  it('is marked by the least specific part used', () => {
    expect(
      skeinLineFor(
        { ...skeins, skeinGrams: 90, skeinWeightUnit: 'g' },
        yarn,
        null,
        IMPERIAL,
      ),
    ).toEqual({ text: '90 g · 200 yd', source: 'default' });
    expect(
      skeinLineFor(
        { ...skeins, skeinGrams: 90, skeinWeightUnit: 'g' },
        yarn,
        mine,
        IMPERIAL,
      ),
    ).toEqual({ text: '90 g · 96 m', source: 'yarn' });
  });

  it('is null for weights, no amount or no known size; lengths work too', () => {
    expect(
      skeinLineFor({ amount: 100, amountUnit: 'g' }, yarn, mine, METRIC),
    ).toBeNull();
    expect(skeinLineFor({}, yarn, mine, METRIC)).toBeNull();
    expect(skeinLineFor(skeins, {}, null, METRIC)).toBeNull();
    expect(
      skeinLineFor({ amount: 300, amountUnit: 'yd' }, yarn, null, METRIC)
        ?.source,
    ).toBe('default');
  });
});

describe('yarnUnitsFrom', () => {
  it('starts weight at g and length at the weather units’ until chosen', () => {
    expect(yarnUnitsFrom(undefined, undefined, null)).toEqual(METRIC);
    expect(yarnUnitsFrom(undefined, '', 'imperial')).toEqual({
      weight: 'g',
      length: 'yd',
    });
    expect(yarnUnitsFrom('oz', 'm', 'imperial')).toEqual({
      weight: 'oz',
      length: 'm',
    });
  });

  it('mixes grams and yards', () => {
    const units: YarnUnits = { weight: 'g', length: 'yd' };
    expect(formatSkein({ grams: 100, yards: 200 }, units)).toBe(
      '100 g · 200 yd',
    );
    expect(skeinUnitsFor({}, units)).toEqual(units);
  });
});
