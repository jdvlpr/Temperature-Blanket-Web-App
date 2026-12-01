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
import { stashYarnSummary } from './stash-yarn';

describe('stashYarnSummary', () => {
  it('names the weight, the colorways and ones no longer listed', () => {
    expect(
      stashYarnSummary({ weightName: 'Worsted', colorways: 6, notListed: 0 }),
    ).toBe('Worsted · 6 colorways');
    expect(
      stashYarnSummary({ weightName: 'Worsted', colorways: 1, notListed: 1 }),
    ).toBe('Worsted · 1 colorway · 1 no longer listed');
  });
  it('leaves out an unknown weight', () => {
    expect(stashYarnSummary({ colorways: 2, notListed: 0 })).toBe(
      '2 colorways',
    );
  });
});
