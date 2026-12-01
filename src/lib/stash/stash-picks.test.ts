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

import type { Color } from '#lib/types/yarn-types.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Owned colorways, by name (the store's has(), without IndexedDB or the catalog)
const owned = new Set<string>();
vi.mock('#lib/storage/stash.svelte.js', () => ({
  myStash: { has: (ref: { name: string }) => owned.has(ref.name) },
}));
vi.mock('#lib/utils/stash-actions.js', () => ({
  stashRef: (color: Color) => ({
    brandId: color.brandId ?? '',
    yarnId: color.yarnId ?? '',
    hex: color.hex ?? '',
    name: color.name ?? '',
  }),
}));

const { StashPicks } = await import('./stash-picks.svelte.js');

const color = (name: string) =>
  ({ brandId: 'malabrigo', yarnId: 'rios', hex: '#112233', name }) as Color;
const teal = color('Teal');
const plum = color('Plum');
const sand = color('Sand');

describe('StashPicks', () => {
  beforeEach(() => {
    owned.clear();
    owned.add('Plum');
  });

  it('starts with the owned colorways checked and nothing changed', () => {
    const picks = new StashPicks();
    expect(picks.isChecked(plum)).toBe(true);
    expect(picks.isChecked(teal)).toBe(false);
    expect(picks.isEmpty).toBe(true);
    expect(picks.adding).toEqual([]);
    expect(picks.removing).toEqual([]);
  });

  it('keeps only what differs from My Stash', () => {
    const picks = new StashPicks();
    picks.toggle(teal);
    picks.toggle(plum);
    expect(picks.isChecked(teal)).toBe(true);
    expect(picks.isChecked(plum)).toBe(false);
    expect(picks.adding).toEqual([teal]);
    expect(picks.removing).toEqual([plum]);
    expect(picks.isEmpty).toBe(false);
  });

  it('checking then unchecking again leaves no change', () => {
    const picks = new StashPicks();
    picks.toggle(teal);
    picks.toggle(teal);
    picks.toggle(plum);
    picks.toggle(plum);
    expect(picks.isEmpty).toBe(true);
  });

  it('gives the cards checkbox selection that follows the picks', () => {
    const picks = new StashPicks();
    expect(picks.selection.checkbox).toBe(true);
    picks.selection.ontoggle(sand);
    expect(picks.selection.isSelected(sand)).toBe(true);
    picks.clear();
    expect(picks.selection.isSelected(sand)).toBe(false);
    expect(picks.isEmpty).toBe(true);
  });
});
