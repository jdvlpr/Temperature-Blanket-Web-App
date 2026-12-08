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

import { describe, expect, it } from 'vitest';
import { fallsBackToPrimary } from './section-backup.js';

describe('fallsBackToPrimary', () => {
  it('falls back when the value is missing', () => {
    expect(fallsBackToPrimary('tmin', null)).toBe(true);
    expect(fallsBackToPrimary('prcp', undefined)).toBe(true);
  });

  it('falls back for rain or snow with none', () => {
    expect(fallsBackToPrimary('prcp', 0)).toBe(true);
    expect(fallsBackToPrimary('snow', 0)).toBe(true);
  });

  it('keeps a real 0 for other values', () => {
    expect(fallsBackToPrimary('tmin', 0)).toBe(false);
    expect(fallsBackToPrimary('tmax', 0)).toBe(false);
    expect(fallsBackToPrimary('moon', 0)).toBe(false);
  });

  it('keeps any value that is there', () => {
    expect(fallsBackToPrimary('prcp', 2.5)).toBe(false);
    expect(fallsBackToPrimary('tavg', -3)).toBe(false);
  });
});
