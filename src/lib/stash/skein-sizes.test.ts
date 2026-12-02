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
  isValidSkeinSizes,
  skeinSizeKey,
  skeinSizeOf,
  withSkeinSize,
  type YarnSkeinSize,
} from './skein-sizes';

const size: YarnSkeinSize = {
  grams: 50,
  yards: 105,
  weightUnit: 'g',
  lengthUnit: 'yd',
};

describe('skein sizes', () => {
  it('are keyed by brand and yarn', () => {
    expect(skeinSizeKey('cascade', '220')).toBe('cascade/220');
    expect(skeinSizeOf({ 'cascade/220': size }, 'cascade', '220')).toEqual(
      size,
    );
    expect(skeinSizeOf({ 'cascade/220': size }, 'cascade', 'heritage')).toBe(
      null,
    );
    expect(skeinSizeOf(undefined, 'cascade', '220')).toBeNull();
  });

  it('set or remove one yarn without changing the map given', () => {
    const before = { 'a/b': size };
    const added = withSkeinSize(before, 'c', 'd', size);
    expect(Object.keys(added)).toEqual(['a/b', 'c/d']);
    expect(Object.keys(before)).toEqual(['a/b']);
    expect(withSkeinSize(added, 'a', 'b', null)).toEqual({ 'c/d': size });
    expect(withSkeinSize(undefined, 'a', 'b', null)).toEqual({});
  });

  it('are valid only as a whole map of valid sizes', () => {
    expect(isValidSkeinSizes({})).toBe(true);
    expect(isValidSkeinSizes({ 'a/b': size })).toBe(true);
    expect(isValidSkeinSizes({ 'a/b': { ...size, grams: null } })).toBe(true);
    expect(isValidSkeinSizes({ 'a/b': { ...size, yards: 0 } })).toBe(false);
    expect(isValidSkeinSizes({ 'a/b/c': size })).toBe(false);
  });
});
