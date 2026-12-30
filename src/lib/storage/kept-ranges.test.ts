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

import type { WeatherDay } from '#lib/types/weather-types.js';
import { describe, expect, it } from 'vitest';
import { keptRanges, weatherFingerprint } from './kept-ranges.svelte';

const day = (tmax: number | null, prcp = 0) =>
  ({
    tmax: { metric: tmax, imperial: tmax === null ? null : tmax * 1.8 + 32 },
    prcp: { metric: prcp, imperial: prcp / 25.4 },
  }) as unknown as WeatherDay;
const temp = [{ id: 'tmax' as const }];

describe('weatherFingerprint', () => {
  it("changes with the gauge's own values only", () => {
    const before = weatherFingerprint(temp, [day(10), day(null)]);
    expect(weatherFingerprint(temp, [day(10, 5), day(null)])).toBe(before);
    expect(weatherFingerprint(temp, [day(11), day(null)])).not.toBe(before);
    expect(weatherFingerprint(temp, [day(10), day(0)])).not.toBe(before);
    expect(weatherFingerprint(temp, [day(10)])).not.toBe(before);
  });
});

describe('keptRanges', () => {
  it('keeps ranges for one gauge, project and weather', () => {
    keptRanges.keep('1', 'temp', 'a');
    expect(keptRanges.isKept('1', 'temp', 'a')).toBe(true);
    expect(keptRanges.isKept('1', 'temp', 'b')).toBe(false);
    expect(keptRanges.isKept('1', 'prcp', 'a')).toBe(false);
    expect(keptRanges.isKept('2', 'temp', 'a')).toBe(false);
    keptRanges.keep('1', 'temp', 'b');
    expect(keptRanges.isKept('1', 'temp', 'a')).toBe(false);
  });
});
