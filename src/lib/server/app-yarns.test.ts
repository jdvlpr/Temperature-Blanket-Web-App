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
  buildAppYarnCatalogV2,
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

  it('marks every copy of a colorway with multiple versions', () => {
    for (const yarn of brands.flatMap((b) => b.yarns)) {
      const colors = yarn.colorways.flatMap((g) => g.colors);
      for (const { name } of colors.filter((c) => c.multipleVersions)) {
        const copies = colors.filter((c) => c.name === name);
        const label = `${yarn.id} ${name}`;
        expect(copies.length, label).toBeGreaterThan(1);
        expect(
          copies.every((c) => c.multipleVersions),
          label,
        ).toBe(true);
        expect(new Set(copies.map((c) => c.hex)).size, label).toBe(
          copies.length,
        );
      }
    }
  });

  it('gives the app the colors with multiple versions by hex', () => {
    const source = {
      name: 'a.com',
      href: 'https://a.com',
      accessed: '2025-04-27',
    } as const;
    const colors = [
      { hex: '#290612', name: 'Plum', multipleVersions: true },
      {
        hex: '#78194F',
        name: 'Plum',
        multipleVersions: true,
        added: '2027-01-01' as const,
      },
      { hex: '#1a1010', name: 'Espresso' },
    ];
    const brand = {
      id: 'b',
      name: 'B',
      yarns: [{ id: 'y', name: 'Y', colorways: [{ source, colors }] }],
    };
    const [sent] = buildAppYarnCatalog([brand as never], '7.10.0').brands[0]
      .yarns[0].sources;
    expect(sent.multipleVersions).toEqual(['#290612', '#78194f']);
    expect(sent.added).toEqual({ '#78194f': '2027-01-01' });
    expect(sent.colors[1]).toEqual(['Plum', '#78194f']);
  });

  describe('shade numbers', () => {
    const source = {
      name: 'a.com',
      href: 'https://a.com',
      accessed: '2025-04-27',
    } as const;
    const brand = (shadeInName?: string) =>
      ({
        id: 'b',
        name: 'B',
        yarns: [
          {
            id: 'y',
            name: 'Y',
            shadeInName,
            colorways: [
              {
                source,
                colors: [
                  { hex: '#FFFFFF', name: 'White', shade: '01' },
                  {
                    hex: '#000000',
                    name: 'Black',
                    variant_href: 'https://a.com/black',
                    multipleVersions: true,
                    added: '2027-01-01',
                  },
                ],
              },
            ],
          },
        ],
      }) as never;
    const v1Names = (style?: string) =>
      buildAppYarnCatalog(
        [brand(style)],
        '1',
      ).brands[0].yarns[0].sources[0].colors.map((color) => color[0]);

    it('v1 keeps the names as they were, for apps that know no numbers', () => {
      expect(v1Names('name (number)')).toEqual(['White (01)', 'Black']);
      expect(v1Names('number - name')).toEqual(['01 - White', 'Black']);
      // Names that never had them stay without
      expect(v1Names()).toEqual(['White', 'Black']);
    });

    it('v2 gives them apart, each color with its own flags', () => {
      const [yarn] = buildAppYarnCatalogV2([brand('name number')], '1')
        .brands[0].yarns;
      expect(yarn.shadeInName).toBe('name number');
      expect(yarn.sources[0].colors).toEqual([
        { name: 'White', hex: '#ffffff', shade: '01' },
        {
          name: 'Black',
          hex: '#000000',
          href: 'https://a.com/black',
          multipleVersions: true,
          added: '2027-01-01',
        },
      ]);
    });

    it('v2 has the same colorways as v1', () => {
      const flat = (catalog: {
        brands: { yarns: { sources: { colors: unknown[] }[] }[] }[];
      }) =>
        catalog.brands.flatMap((b) =>
          b.yarns.flatMap((y) => y.sources.flatMap((s) => s.colors)),
        ).length;
      expect(flat(buildAppYarnCatalogV2(brands, '1'))).toBe(
        flat(buildAppYarnCatalog(brands, '1')),
      );
    });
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
    const first = await appYarnCatalogResponse('7.1.0', 'v1');
    const again = await appYarnCatalogResponse('7.1.0', 'v1');
    expect(again.etag).toBe(first.etag);
    expect(first.etag).toMatch(/^"[0-9a-f]{32}"$/);
    expect(JSON.parse(first.body).brands).toHaveLength(brands.length);
  });
});
