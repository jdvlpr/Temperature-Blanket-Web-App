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
import { parseSelectEntry } from './select-entry';

describe('parseSelectEntry', () => {
  it('reads select', () => {
    expect(parseSelectEntry('?select=1&f=malabrigo-rios')).toEqual({
      select: true,
    });
    expect(parseSelectEntry(new URLSearchParams('select=1'))).toEqual({
      select: true,
    });
  });
  it('is off without select=1, and ignores an old return', () => {
    expect(parseSelectEntry('')).toEqual({ select: false });
    expect(parseSelectEntry('?select=0')).toEqual({ select: false });
    expect(parseSelectEntry('?return=%2Fmy-stash')).toEqual({ select: false });
    expect(parseSelectEntry('?select=1&return=//evil.com')).toEqual({
      select: true,
    });
  });
});
