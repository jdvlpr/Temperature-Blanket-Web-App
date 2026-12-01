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
  parseStashRowHash,
  parseStashYarnKey,
  stashListHref,
  stashRowId,
  stashYarnHref,
  stashYarnKey,
} from './yarn-key';

describe('stash yarn keys', () => {
  it('round-trips a yarn', () => {
    const key = stashYarnKey('malabrigo', 'rios');
    expect(key).toBe('malabrigo-rios');
    expect(parseStashYarnKey(key)).toEqual({
      brandId: 'malabrigo',
      yarnId: 'rios',
    });
  });
  it('keeps underscores inside ids', () => {
    expect(parseStashYarnKey('lion_brand-wool_ease')).toEqual({
      brandId: 'lion_brand',
      yarnId: 'wool_ease',
    });
  });
  it('refuses anything else', () => {
    for (const value of [
      '',
      null,
      undefined,
      'malabrigo',
      'a-b-c',
      'Malabrigo-Rios',
      '-rios',
      'a-',
    ])
      expect(parseStashYarnKey(value)).toBeNull();
  });
});

describe('stash addresses', () => {
  it('builds a yarn screen and a list address', () => {
    expect(stashYarnHref('malabrigo', 'rios')).toBe(
      '/my-stash?yarn=malabrigo-rios',
    );
    expect(stashListHref()).toBe('/my-stash');
    expect(stashListHref({ brandId: 'malabrigo', yarnId: 'rios' })).toBe(
      '/my-stash#yarn-malabrigo-rios',
    );
    expect(stashRowId('malabrigo', 'rios')).toBe('yarn-malabrigo-rios');
  });
  it('reads a row hash', () => {
    expect(parseStashRowHash('#yarn-malabrigo-rios')).toEqual({
      brandId: 'malabrigo',
      yarnId: 'rios',
    });
    expect(parseStashRowHash('#other')).toBeNull();
    expect(parseStashRowHash('')).toBeNull();
  });
});
