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
import { describe, expect, it } from 'vitest';
import { FinderPicks } from './finder-picks.svelte.js';

const color = (name: string, hex = '#112233') =>
  ({ brandId: 'malabrigo', yarnId: 'rios', hex, name }) as Color;
const teal = color('Teal');
const plum = color('Plum');
const sand = color('Sand');
const moss = color('Moss');

describe('FinderPicks', () => {
  it('starts empty', () => {
    const picks = new FinderPicks();
    expect(picks.size).toBe(0);
    expect(picks.colors).toEqual([]);
    expect(picks.has(teal)).toBe(false);
    expect(picks.number(teal)).toBeUndefined();
  });

  it('keeps the order the colorways were ticked in, numbered from 1', () => {
    const picks = new FinderPicks();
    picks.toggle(sand);
    picks.toggle(teal);
    picks.toggle(plum);
    expect(picks.colors).toEqual([sand, teal, plum]);
    expect(picks.number(sand)).toBe(1);
    expect(picks.number(teal)).toBe(2);
    expect(picks.number(plum)).toBe(3);
    expect(picks.size).toBe(3);
  });

  it('unticking closes the gap, and ticking again goes to the end', () => {
    const picks = new FinderPicks();
    picks.toggle(sand);
    picks.toggle(teal);
    picks.toggle(plum);
    picks.toggle(teal);
    expect(picks.has(teal)).toBe(false);
    expect(picks.number(teal)).toBeUndefined();
    expect(picks.number(plum)).toBe(2);
    picks.toggle(teal);
    expect(picks.colors).toEqual([sand, plum, teal]);
    expect(picks.number(teal)).toBe(3);
  });

  it('tells colorways that share a hex code apart', () => {
    const picks = new FinderPicks();
    picks.toggle(teal);
    expect(picks.has(color('Teal Twin'))).toBe(false);
  });

  it('adds many after the existing picks, in the order given, skipping the picked', () => {
    const picks = new FinderPicks();
    picks.toggle(moss);
    picks.toggle(plum);
    picks.addAll([sand, plum, teal, moss]);
    expect(picks.colors).toEqual([moss, plum, sand, teal]);
    expect(picks.number(teal)).toBe(4);
  });

  it('clears', () => {
    const picks = new FinderPicks();
    picks.addAll([sand, teal]);
    picks.clear();
    expect(picks.size).toBe(0);
    expect(picks.number(sand)).toBeUndefined();
  });

  it('gives the cards checkbox selection with pick numbers that follows the picks', () => {
    const picks = new FinderPicks();
    expect(picks.selection.checkbox).toBe(true);
    picks.selection.ontoggle(sand);
    picks.selection.ontoggle(teal);
    expect(picks.selection.isSelected(teal)).toBe(true);
    expect(picks.selection.pickNumber?.(teal)).toBe(2);
    picks.selection.ontoggle(sand);
    expect(picks.selection.isSelected(sand)).toBe(false);
    expect(picks.selection.pickNumber?.(teal)).toBe(1);
  });
});
