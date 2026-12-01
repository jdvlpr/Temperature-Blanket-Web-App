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

import type { Color } from '#lib/types/yarn-types.js';
import { describe, expect, it } from 'vitest';
import {
  STASH_EMPTY_REASON,
  STASH_LOADING_REASON,
  STASH_SIGN_IN_REASON,
  STASH_UNLISTED_REASON,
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
});
