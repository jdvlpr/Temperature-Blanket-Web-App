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

// Choosing colorways for My Stash (the Add Yarn dialog; the finder's Select
// mode picks for actions instead, see FinderPicks): owned colorways start
// checked, and only what differs from My Stash is kept (colorway key -> what it
// should become), so choices survive scrolling and filters and Done saves them
// as one change.

import type { ColorwaySelection } from '#lib/components/yarn-colorways/colorway-utils.js';
import { colorwayKey } from '#lib/stash/resolve.js';
import { myStash } from '#lib/storage/stash.svelte.js';
import type { Color } from '#lib/types/yarn-types.js';
import { stashRef } from '#lib/utils/stash-actions.js';
import { SvelteMap } from 'svelte/reactivity';

export class StashPicks {
  #picks = new SvelteMap<string, { colorway: Color; want: boolean }>();

  /** Whether a colorway is checked: what was chosen, else whether it's owned */
  isChecked = (colorway: Color): boolean =>
    this.#picks.get(colorwayKey(stashRef(colorway)))?.want ??
    myStash.has(stashRef(colorway));

  toggle = (colorway: Color) => {
    const key = colorwayKey(stashRef(colorway));
    const want = !this.isChecked(colorway);
    if (want === myStash.has(stashRef(colorway))) this.#picks.delete(key);
    else this.#picks.set(key, { colorway, want });
  };

  /** Checked now, not owned yet */
  get adding(): Color[] {
    return [...this.#picks.values()]
      .filter((pick) => pick.want)
      .map((pick) => pick.colorway);
  }

  /** Owned, unchecked now */
  get removing(): Color[] {
    return [...this.#picks.values()]
      .filter((pick) => !pick.want)
      .map((pick) => pick.colorway);
  }

  /** Nothing differs from My Stash */
  get isEmpty(): boolean {
    return this.#picks.size === 0;
  }

  clear() {
    this.#picks.clear();
  }

  /** What the cards and rows need: checkboxes, named by their colorway */
  selection: ColorwaySelection = {
    isSelected: this.isChecked,
    ontoggle: this.toggle,
    checkbox: true,
  };
}
