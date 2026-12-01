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
  parseSelectEntry,
  selectModeHref,
  stashReturnPath,
} from './select-entry';

describe('stashReturnPath', () => {
  it('keeps same-site paths, with their query and hash', () => {
    expect(stashReturnPath('/my-stash?yarn=malabrigo_rios#row')).toBe(
      '/my-stash?yarn=malabrigo_rios#row',
    );
  });
  it('refuses anything that could leave the site', () => {
    for (const value of [
      '',
      null,
      'https://example.com',
      '//example.com',
      '/\\example.com',
      'my-stash',
      '/a\nb',
      // Dot segments that leave "//host" behind
      '/..//example.com',
      '/.//example.com',
      '/a/..//example.com',
      '/%2e%2e//example.com',
    ])
      expect(stashReturnPath(value)).toBeNull();
  });
});

describe('parseSelectEntry', () => {
  it('reads select and return', () => {
    expect(
      parseSelectEntry('?select=1&f=malabrigo-rios&return=%2Fmy-stash'),
    ).toEqual({ select: true, returnTo: '/my-stash' });
  });
  it('ignores return without select, and a bad return', () => {
    expect(parseSelectEntry('?return=%2Fmy-stash')).toEqual({
      select: false,
      returnTo: null,
    });
    expect(parseSelectEntry('?select=1&return=//evil.com')).toEqual({
      select: true,
      returnTo: null,
    });
  });
});

describe('selectModeHref', () => {
  it('builds the finder address for one yarn', () => {
    const href = selectModeHref({
      brandId: 'malabrigo',
      yarnId: 'rios',
      returnTo: '/my-stash?yarn=malabrigo-rios',
    });
    const url = new URL(href, 'https://x.test');
    expect(url.pathname).toBe('/yarn-colorway-finder');
    expect(parseSelectEntry(url.searchParams)).toEqual({
      select: true,
      returnTo: '/my-stash?yarn=malabrigo-rios',
    });
    expect(url.searchParams.get('f')).toBe('malabrigo-rios');
  });
});
