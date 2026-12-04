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
import {
  colorwayKey,
  rangeOn,
  rangeToggles,
  type ColorwaySelection,
} from './colorway-utils';

/**
 * Shift-click (or Shift+Space / Shift+Enter, by `key`) on a checkbox card or
 * row checks or unchecks the run from the one clicked before, in the order
 * shown. One per list: the anchor is the last colorway clicked in it.
 * `announcement` says what a range did, for a polite live region.
 */
export class RangeSelect {
  #anchor: string | null = null;
  announcement = $state('');

  click(
    event: { shiftKey: boolean },
    colorway: Color,
    colorways: readonly Color[],
    selection: ColorwaySelection,
  ) {
    const range =
      rangeOn(selection) && event.shiftKey && this.#anchor !== null
        ? rangeToggles(colorways, this.#anchor, colorway, selection.isSelected)
        : null;
    if (!range) {
      selection.ontoggle(colorway);
      this.announcement = '';
    } else {
      // A shift-click selects the page's text between the two: not wanted here
      window.getSelection()?.removeAllRanges();
      for (const c of range.toggle) selection.ontoggle(c);
      const n = range.toggle.length;
      this.announcement = n
        ? `${range.select ? (selection.checkbox ? 'Checked' : 'Selected') : selection.checkbox ? 'Unchecked' : 'Deselected'} ${n.toLocaleString()} ${n === 1 ? 'colorway' : 'colorways'}`
        : '';
    }
    this.#anchor = colorwayKey(colorway);
  }

  /** Shift+Space or Shift+Enter: the same as a Shift-click (the button's own click is stopped) */
  key(
    event: KeyboardEvent,
    colorway: Color,
    colorways: readonly Color[],
    selection: ColorwaySelection,
  ) {
    if (!rangeOn(selection) || !event.shiftKey) return;
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    this.click(event, colorway, colorways, selection);
  }
}
