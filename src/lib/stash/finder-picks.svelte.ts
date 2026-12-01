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

// The colorways picked in the finder's Select mode, in the order they were
// ticked: palettes and projects made from them use that order, and each card
// shows its number. Nothing to do with My Stash (see StashPicks, which is "the
// checks are my stash"), so Select starts empty and an action decides what the
// picks are for.

import {
  colorwayKey,
  type ColorwaySelection,
} from '#lib/components/yarn-colorways/colorway-utils.js';
import type { Color } from '#lib/types/yarn-types.js';
import { SvelteMap } from 'svelte/reactivity';

export class FinderPicks {
  // A Map keeps the order its keys went in, so that is the pick order
  #picks = new SvelteMap<string, Color>();

  // Each pick's number (from 1), worked out once rather than for every card
  #numbers = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt whenever the picks change, never changed after
    const numbers = new Map<string, number>();
    for (const key of this.#picks.keys()) numbers.set(key, numbers.size + 1);
    return numbers;
  });

  has = (colorway: Color): boolean => this.#picks.has(colorwayKey(colorway));

  /** A pick's number, from 1 (undefined when it isn't picked) */
  number = (colorway: Color): number | undefined =>
    this.#numbers.get(colorwayKey(colorway));

  /** Picks it, at the end; or takes it out, and the ones after it move up */
  toggle = (colorway: Color) => {
    const key = colorwayKey(colorway);
    if (this.#picks.has(key)) this.#picks.delete(key);
    else this.#picks.set(key, colorway);
  };

  /** Picks the ones not picked yet, after the existing picks, in the order given */
  addAll(colorways: Color[]) {
    for (const colorway of colorways) {
      const key = colorwayKey(colorway);
      if (!this.#picks.has(key)) this.#picks.set(key, colorway);
    }
  }

  /** The picks, in the order picked */
  get colors(): Color[] {
    return [...this.#picks.values()];
  }

  get size(): number {
    return this.#picks.size;
  }

  clear() {
    this.#picks.clear();
  }

  /** What the cards and rows need: checkboxes with their pick numbers */
  selection: ColorwaySelection = {
    isSelected: this.has,
    ontoggle: this.toggle,
    checkbox: true,
    pickNumber: this.number,
  };
}
