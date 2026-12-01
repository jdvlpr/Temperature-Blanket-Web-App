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
  buildCatalogIndex,
  colorwayKey,
  inStash,
  resolveEntry,
  stashKeys,
  type ColorwayRef,
} from './resolve';
import fixtures from './resolve-fixtures.json';

// The same fixture file runs in the iOS app's TBCore tests: keep it language-neutral.

const index = buildCatalogIndex(fixtures.catalog, fixtures.legacyYarnIds);

describe('resolveEntry', () => {
  for (const { name, entry, expected } of fixtures.cases)
    it(name, () => {
      expect(resolveEntry(index, entry)).toEqual(expected);
    });
});

describe('colorwayKey', () => {
  for (const { colorway, key } of fixtures.keys)
    it(key, () => {
      expect(colorwayKey(colorway)).toBe(key);
    });
});

describe('inStash', () => {
  const keys = stashKeys(index, fixtures.membership.stash);
  for (const { name, colorway, inStash: expected } of fixtures.membership
    .checks)
    it(name, () => {
      expect(inStash(index, keys, colorway)).toBe(expected);
    });

  it('counts a colorway once however many entries stand for it', () => {
    const twice = stashKeys(index, [
      fixtures.catalog[4],
      { ...fixtures.catalog[4], name: 'Sun Rise' },
    ]);
    expect(twice.size).toBe(1);
  });
});

describe('buildCatalogIndex', () => {
  it('leaves out colorways missing a part', () => {
    const partial = buildCatalogIndex([
      { brandId: 'a', yarnId: 'b', hex: '#000000', name: 'Ok' },
      { brandId: 'a', yarnId: 'b', hex: '', name: 'No hex' },
    ] as ColorwayRef[]);
    expect(partial.byKey.size).toBe(1);
  });

  it('uses the app’s legacy yarn ids by default', () => {
    const real = buildCatalogIndex([
      {
        brandId: 'drops',
        yarnId: 'baby_merino',
        hex: '#ffffff',
        name: 'White',
      },
    ]);
    expect(
      resolveEntry(real, {
        brandId: 'drops',
        yarnId: 'baby-merino',
        hex: '#ffffff',
        name: 'White',
      }),
    ).toMatchObject({ status: 'listed', changed: true });
  });
});
