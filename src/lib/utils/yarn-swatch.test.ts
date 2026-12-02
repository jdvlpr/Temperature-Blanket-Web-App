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
import { swatchDates, swatchDetail, swatchHint } from './yarn-swatch';

// ICU puts thin spaces around a range's dash; the words close them up anyway
describe('swatchDates', () => {
  it('words one day, and a span closed up within a month', () => {
    expect(swatchDates('2025-01-01', '2025-01-01', true)).toBe('Jan 1, 2025');
    expect(swatchDates('2025-01-01', '2025-01-07', true)).toBe('Jan 1–7, 2025');
    expect(swatchDates('2025-01-01', '2025-01-01', false)).toBe('Jan 1');
  });

  it('keeps both ends of a span across months', () => {
    expect(swatchDates('2025-01-01', '2025-04-02', false)).toBe(
      'Jan 1 – Apr 2',
    );
  });

  it('is the weather day, not shifted by the time zone', () => {
    expect(swatchDates('2025-03-09', '2025-03-09', true)).toBe('Mar 9, 2025');
    expect(swatchDates('2025-12-31', '2025-12-31', true)).toBe('Dec 31, 2025');
  });
});

describe('swatchDetail', () => {
  const base = {
    units: 1,
    size: 300,
    noun: 'day',
    stitches: false,
    fixedRow: false,
  } as const;

  it('says a row of stitches for Rows with a fixed length, else the stitches', () => {
    expect(swatchDetail({ ...base, stitches: true, fixedRow: true })).toBe(
      '1 row of 300 stitches',
    );
    expect(swatchDetail({ ...base, stitches: true })).toBe('300 stitches');
    expect(swatchDetail({ ...base, stitches: true, size: 1 })).toBe('1 stitch');
  });

  it('says the units where stitches are not counted', () => {
    expect(swatchDetail({ ...base, noun: 'square' })).toBe('1 square');
    expect(swatchDetail({ ...base, noun: 'round', units: 7 })).toBe(
      'the first 7 rounds',
    );
    expect(swatchDetail({ ...base, noun: 'day', units: 2 })).toBe(
      'the first 2 days',
    );
  });

  it('makes the hint', () => {
    expect(swatchHint('Jan 1, 2025', '1 row of 300 stitches')).toBe(
      'Make a test swatch for Jan 1, 2025 (1 row of 300 stitches), weigh it, and enter its weight here.',
    );
  });
});
