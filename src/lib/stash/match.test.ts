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

import type { Brand, Color } from '#lib/types/yarn-types.js';
import { describe, expect, it } from 'vitest';
import {
  STASH_EMPTY_REASON,
  STASH_LOADING_REASON,
  STASH_SIGN_IN_REASON,
  STASH_UNLISTED_REASON,
  fitYarnPick,
  stashBrands,
  stashPhotoSizeNote,
  stashPool,
  stashPoolAvailability,
  stashRandomSizeNote,
} from './match';

const color = (name: string, hex: string, extra: Partial<Color> = {}): Color =>
  ({ brandId: 'b', yarnId: 'y', name, hex, ...extra }) as Color;

const RED = color('Red', '#ff0000');
const BLUE = color('Blue', '#0000ff');
const GREEN = color('Green', '#00ff00');

const stashColorway = (colorway: Color | null) => ({
  listed: !!colorway,
  colorway,
});

describe('stashPoolAvailability', () => {
  const yarns = [{ colorways: [stashColorway(RED), stashColorway(BLUE)] }];

  it('is available with the count of listed colorways', () => {
    expect(
      stashPoolAvailability({ signedIn: true, ready: true, yarns }),
    ).toEqual({ available: true, count: 2 });
  });

  it('says why when signed out, loading, empty, or nothing is listed', () => {
    expect(
      stashPoolAvailability({ signedIn: false, ready: true, yarns }),
    ).toEqual({ available: false, reason: STASH_SIGN_IN_REASON });
    expect(
      stashPoolAvailability({ signedIn: true, ready: false, yarns }),
    ).toEqual({ available: false, reason: STASH_LOADING_REASON });
    expect(
      stashPoolAvailability({ signedIn: true, ready: true, yarns: [] }),
    ).toEqual({ available: false, reason: STASH_EMPTY_REASON });
    expect(
      stashPoolAvailability({
        signedIn: true,
        ready: true,
        yarns: [{ colorways: [stashColorway(null)] }],
      }),
    ).toEqual({ available: false, reason: STASH_UNLISTED_REASON });
  });

  it('puts signing in before the other reasons', () => {
    expect(
      stashPoolAvailability({ signedIn: false, ready: false, yarns: [] }),
    ).toEqual({ available: false, reason: STASH_SIGN_IN_REASON });
  });
});

describe('stashPool', () => {
  it('keeps the owned colorways of the list given, once each, in its order', () => {
    const withLink = { ...BLUE, affiliateHref: 'https://example.com' } as Color;
    const pool = stashPool(
      [
        {
          colorways: [
            stashColorway(BLUE),
            stashColorway(RED),
            stashColorway(RED),
          ],
        },
      ],
      [RED, GREEN, withLink, { ...RED }],
    );
    expect(pool).toEqual([RED, withLink]);
  });

  it('skips colorways no longer listed and colors without a yarn', () => {
    const custom = { hex: '#123456', name: 'Mine' } as Color;
    expect(
      stashPool(
        [{ colorways: [stashColorway(null), stashColorway(RED)] }],
        [custom, RED, BLUE],
      ),
    ).toEqual([RED]);
  });

  it('is empty for an empty stash', () => {
    expect(stashPool([], [RED, BLUE])).toEqual([]);
  });
});

describe('size notes', () => {
  it('say nothing when My Stash has enough colorways', () => {
    expect(stashPhotoSizeNote(5, 5)).toBeNull();
    expect(stashRandomSizeNote(8, 5)).toBeNull();
  });

  it('explain what happens with too few', () => {
    expect(stashPhotoSizeNote(1, 4)).toBe(
      'My Stash has only 1 colorway, so Auto Palette may pick fewer colors, and colors you pick by hand may share a colorway.',
    );
    expect(stashRandomSizeNote(3, 10)).toBe(
      'My Stash has only 3 colorways, so some colors repeat.',
    );
  });

  it('say the yarn picked narrows it', () => {
    expect(stashRandomSizeNote(1, 10, true)).toBe(
      'Only 1 colorway in My Stash matches the yarn picked, so some colors repeat.',
    );
  });
});

// A catalog: brand b (yarns y, worsted, and z, dk) and brand c (yarn x, worsted)
const source = (...colors: Color[]) => ({
  source: { name: 's', href: 'h', accessed: '2026-01-01' as const },
  colors: colors.map(({ name, hex }) => ({ name, hex })),
});
const CATALOG = [
  {
    id: 'b',
    name: 'B',
    yarns: [
      { id: 'y', name: 'Y', weightId: 'w', colorways: [source(RED, BLUE)] },
      {
        id: 'z',
        name: 'Z',
        weightId: 'd',
        colorways: [source(color('Pink', '#ff00ff', { yarnId: 'z' }))],
      },
    ],
  },
  {
    id: 'c',
    name: 'C',
    yarns: [
      {
        id: 'x',
        name: 'X',
        weightId: 'w',
        colorways: [
          source(color('Grey', '#888888', { brandId: 'c', yarnId: 'x' })),
        ],
      },
    ],
  },
] as unknown as Brand[];

describe('stashBrands', () => {
  it('keeps only the brands, yarns and colorways My Stash holds', () => {
    const brands = stashBrands(
      [{ colorways: [stashColorway(BLUE), stashColorway(null)] }],
      CATALOG,
    );
    expect(brands.map(({ id }) => id)).toEqual(['b']);
    expect(brands[0].yarns.map(({ id }) => id)).toEqual(['y']);
    expect(brands[0].yarns[0].colorways[0].colors).toEqual([
      { name: 'Blue', hex: '#0000ff' },
    ]);
  });

  it('is empty for an empty stash', () => {
    expect(stashBrands([], CATALOG)).toEqual([]);
  });
});

describe('fitYarnPick', () => {
  // Owns Red (b y, worsted) and Grey (c x, worsted)
  const brands = stashBrands(
    [
      {
        colorways: [
          stashColorway(RED),
          stashColorway(
            color('Grey', '#888888', { brandId: 'c', yarnId: 'x' }),
          ),
        ],
      },
    ],
    CATALOG,
  );

  it('keeps picks that fit', () => {
    expect(
      fitYarnPick({ brandId: 'b', yarnId: 'y', weightId: 'w' }, brands),
    ).toEqual({ brandId: 'b', yarnId: 'y', weightId: 'w' });
  });

  it('goes back to any for a brand not in My Stash', () => {
    expect(fitYarnPick({ brandId: 'q', yarnId: 'y' }, brands)).toEqual({
      brandId: undefined,
      yarnId: undefined,
      weightId: undefined,
    });
  });

  it('goes back to any for a yarn not in My Stash, but keeps an owned brand', () => {
    expect(fitYarnPick({ brandId: 'b', yarnId: 'z' }, brands)).toEqual({
      brandId: undefined,
      yarnId: undefined,
      weightId: undefined,
    });
    expect(fitYarnPick({ brandId: 'b' }, brands).brandId).toBe('b');
  });

  it('drops a weight none of the yarns left has', () => {
    expect(fitYarnPick({ weightId: 'd' }, brands).weightId).toBeUndefined();
    expect(fitYarnPick({ brandId: 'c', weightId: 'w' }, brands)).toEqual({
      brandId: 'c',
      yarnId: undefined,
      weightId: 'w',
    });
  });
});
