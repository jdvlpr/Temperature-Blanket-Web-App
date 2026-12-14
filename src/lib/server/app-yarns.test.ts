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
import { brands } from '#lib/data/yarns/brands.js';
import {
  appKeyMatches,
  appYarnCatalogResponse,
  buildAppYarnCatalog,
  etagMatches,
} from './app-yarns.js';

describe('the iPhone app’s yarn catalog', () => {
  it('has every brand, yarn and colorway in the app’s shape', () => {
    const catalog = buildAppYarnCatalog(brands, '7.1.0');
    expect(catalog.version).toBe('7.1.0');
    expect(catalog.brands).toHaveLength(brands.length);
    const yarns = catalog.brands.flatMap((b) => b.yarns);
    expect(yarns).toHaveLength(brands.flatMap((b) => b.yarns).length);
    const colors = yarns.flatMap((y) => y.sources.flatMap((s) => s.colors));
    expect(colors.length).toBeGreaterThan(1000);
    for (const color of colors) {
      expect(color[1]).toMatch(/^#[0-9a-f]{6}$/);
      expect(color.length === 2 || color.length === 3).toBe(true);
    }
    // Optional keys are left out, not sent empty
    const json = JSON.stringify(catalog);
    expect(json).not.toContain('"w":null');
    expect(json).not.toContain('"gone":null');
    expect(json).not.toContain('"unlisted":null');
  });

  it('marks every unavailable and unlisted group, as the app carries them', () => {
    const catalog = buildAppYarnCatalog(brands, '7.5.0');
    const sources = catalog.brands.flatMap((b) =>
      b.yarns.flatMap((y) => y.sources),
    );
    const groups = brands.flatMap((b) => b.yarns.flatMap((y) => y.colorways));
    const count = (list: unknown[]) => list.length;
    expect(count(sources.filter((s) => s.gone))).toBe(
      count(groups.filter((g) => g.source.unavailable)),
    );
    expect(count(sources.filter((s) => s.unlisted))).toBe(
      count(groups.filter((g) => g.source.unlisted)),
    );
    expect(sources.some((s) => s.unlisted)).toBe(true);
  });

  it('only matches the exact key', () => {
    expect(appKeyMatches('abc', 'abc')).toBe(true);
    expect(appKeyMatches('abd', 'abc')).toBe(false);
    expect(appKeyMatches('abcd', 'abc')).toBe(false);
    expect(appKeyMatches('ab', 'abc')).toBe(false);
    expect(appKeyMatches(null, 'abc')).toBe(false);
    expect(appKeyMatches('', '')).toBe(false);
    expect(appKeyMatches('abc', undefined)).toBe(false);
  });

  it('reads If-None-Match', () => {
    expect(etagMatches('"a1"', '"a1"')).toBe(true);
    expect(etagMatches('W/"a1"', '"a1"')).toBe(true);
    expect(etagMatches('"b2", "a1"', '"a1"')).toBe(true);
    expect(etagMatches('"b2"', '"a1"')).toBe(false);
    expect(etagMatches(null, '"a1"')).toBe(false);
  });

  it('gives the same ETag for the same catalog', async () => {
    const first = await appYarnCatalogResponse('7.1.0');
    const again = await appYarnCatalogResponse('7.1.0');
    expect(again.etag).toBe(first.etag);
    expect(first.etag).toMatch(/^"[0-9a-f]{32}"$/);
    expect(JSON.parse(first.body).brands).toHaveLength(brands.length);
  });
});
