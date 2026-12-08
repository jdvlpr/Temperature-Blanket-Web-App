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
import { linkMatchesSaved } from './link-matches-saved.js';

const saved =
  'https://x.test/?project=abc&v=7.0.0#l=1,2024-01-01,2024-12-31&t=aaa&p=rows';

describe('linkMatchesSaved', () => {
  it('matches the saved link itself', () => {
    expect(linkMatchesSaved(saved, saved)).toBe(true);
  });

  it('ignores the name a shared link carries, the gallery page and the version', () => {
    expect(
      linkMatchesSaved(
        saved,
        'https://x.test/?project=abc&v=6.0.0&g=12#l=1,2024-01-01,2024-12-31&t=aaa&p=rows&m=My+Blanket',
      ),
    ).toBe(true);
  });

  it('ignores the order of the settings', () => {
    expect(
      linkMatchesSaved(
        saved,
        'https://x.test/?project=abc#p=rows&t=aaa&l=1,2024-01-01,2024-12-31',
      ),
    ).toBe(true);
  });

  it('matches a link naming only the project', () => {
    expect(linkMatchesSaved(saved, 'https://x.test/?project=abc')).toBe(true);
    expect(linkMatchesSaved(saved, 'https://x.test/?project=abc#')).toBe(true);
  });

  it('differs when a setting differs', () => {
    expect(
      linkMatchesSaved(
        saved,
        'https://x.test/?project=abc#l=1,2024-01-01,2024-12-31&t=bbb&p=rows',
      ),
    ).toBe(false);
    expect(
      linkMatchesSaved(
        saved,
        'https://x.test/?project=abc#l=1,2024-01-01,2024-12-31&t=aaa',
      ),
    ).toBe(false);
  });
});
