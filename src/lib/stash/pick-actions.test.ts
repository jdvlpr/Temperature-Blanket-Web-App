// Copyright (c) 2026, Thomas (https://github.com/jdvlpr)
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
import { readPastedColors } from '#lib/utils/color-utils.js';
import { describe, expect, it } from 'vitest';
import {
  MAX_PALETTE_PICKS,
  MAX_SELECT_ALL,
  hexCodesText,
  messageForCopiedHexes,
  messageForCopiedNames,
  namesText,
  needsPicks,
  paletteReason,
  selectAllReason,
  selectedCount,
} from './pick-actions';

const colors = [
  { hex: '#112233', brandName: 'Malabrigo', yarnName: 'Rios', name: 'Teal' },
  {
    hex: '#aabbcc',
    brandName: 'Lion Brand',
    yarnName: 'Wool-Ease',
    name: 'Sand',
  },
] as Color[];

describe('the reasons an action is out of reach', () => {
  it('asks for picks first', () => {
    expect(needsPicks(0)).toBe('Pick colorways first');
    expect(needsPicks(1)).toBeNull();
    expect(paletteReason(0)).toBe('Pick colorways first');
  });

  it('holds a palette to its limit', () => {
    expect(paletteReason(MAX_PALETTE_PICKS)).toBeNull();
    expect(paletteReason(MAX_PALETTE_PICKS + 1)).toBe(
      'A palette holds up to 40 colors',
    );
  });

  it('holds Select All Shown to its limit', () => {
    expect(selectAllReason(0)).toBe('No colorways shown');
    expect(selectAllReason(MAX_SELECT_ALL)).toBeNull();
    expect(selectAllReason(MAX_SELECT_ALL + 1)).toBe(
      'Up to 500 at a time. Narrow the list first',
    );
  });
});

describe('what is copied', () => {
  it('writes hex codes separated by commas, which Paste Colors reads back in order', () => {
    const text = hexCodesText(colors);
    expect(text).toBe('#112233, #aabbcc');
    const { colors: read } = readPastedColors(text);
    expect(read.map((color) => color.hex)).toEqual(['#112233', '#aabbcc']);
  });

  it('writes one Brand Yarn Name a line', () => {
    expect(namesText(colors)).toBe(
      'Malabrigo Rios Teal\nLion Brand Wool-Ease Sand',
    );
    expect(namesText([{ name: 'Teal' }])).toBe('Teal');
  });

  it('says what was copied, and how many', () => {
    expect(messageForCopiedHexes(1)).toBe('Copied 1 hex code');
    expect(messageForCopiedHexes(3)).toBe('Copied 3 hex codes');
    expect(messageForCopiedNames(1)).toBe('Copied 1 name');
    expect(messageForCopiedNames(1200)).toBe('Copied 1,200 names');
  });

  it('counts the picks', () => {
    expect(selectedCount(0)).toBe('0 selected');
    expect(selectedCount(3)).toBe('3 selected');
  });
});
