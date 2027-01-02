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
  colorwayMatches,
  colorwayTitle,
  nameWithShade,
  oldColorwayName,
} from './colorway-name.js';

const violet = { name: 'Violet', shade: '25' };

describe('colorwayTitle', () => {
  it('puts the number after the name', () => {
    expect(colorwayTitle(violet)).toBe('Violet 25');
    expect(colorwayTitle({ name: 'Violet' })).toBe('Violet');
    expect(colorwayTitle({})).toBe('');
    expect(colorwayTitle(undefined)).toBe('');
  });
});

describe('nameWithShade', () => {
  it('writes each style', () => {
    const white = { name: 'White', shade: '01' };
    expect(nameWithShade(white, 'number name')).toBe('01 White');
    expect(nameWithShade(white, 'name number')).toBe('White 01');
    expect(nameWithShade(white, 'number - name')).toBe('01 - White');
    expect(nameWithShade(white, 'name - number')).toBe('White - 01');
    expect(nameWithShade(white, 'name (number)')).toBe('White (01)');
    expect(nameWithShade(white, undefined)).toBe('White');
    expect(nameWithShade({ name: 'White' }, 'name number')).toBe('White');
  });
});

describe('oldColorwayName', () => {
  it("is in the yarn's style, unless the color has its own", () => {
    const color = { name: 'Scarlet Red', shade: '4018' };
    expect(oldColorwayName(color, 'name number')).toBe('Scarlet Red 4018');
    expect(
      oldColorwayName({ ...color, oldName: 'Scarlet Red4018' }, 'name number'),
    ).toBe('Scarlet Red4018');
  });
});

describe('colorwayMatches', () => {
  it('finds a name, a number, or both in either order', () => {
    for (const text of ['', 'viol', '25', 'Violet 25', '25 violet'])
      expect(colorwayMatches(violet, text), text).toBe(true);
    expect(colorwayMatches(violet, '26')).toBe(false);
  });
});

describe('the yarn data', () => {
  const yarns = brands.flatMap((brand) =>
    brand.yarns.map((yarn) => ({
      label: `${brand.id}-${yarn.id}`,
      yarn,
      colors: yarn.colorways.flatMap((group) => group.colors),
    })),
  );

  it('has shade numbers as text with a digit, on colors with a name', () => {
    for (const { label, colors } of yarns)
      for (const color of colors) {
        if (color.shade === undefined) continue;
        expect(typeof color.shade, label).toBe('string');
        expect(color.shade, label).toMatch(/^\S*\d\S*$/);
        expect(color.name?.trim(), label).toBeTruthy();
        expect(color.name?.split(/[\s()]+/), label).not.toContain(color.shade);
      }
  });

  it('has old names only where a number was in one', () => {
    for (const { label, yarn, colors } of yarns) {
      for (const color of colors)
        if (color.oldName !== undefined) {
          expect(color.shade, label).toBeTruthy();
          expect(color.oldName.replaceAll(' ', ''), label).toContain(
            color.shade,
          );
          expect(color.oldName, label).not.toBe(
            nameWithShade(color, yarn.shadeInName),
          );
        }
      if (yarn.shadeInName)
        expect(
          colors.some((color) => color.shade),
          label,
        ).toBe(true);
    }
  });
});
