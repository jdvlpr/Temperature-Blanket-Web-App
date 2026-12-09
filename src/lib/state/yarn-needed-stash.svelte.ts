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

// Yarn Needed against My Stash: each colorway's line (yarn-needed.svelte.ts)
// with how much of it My Stash holds (what's left), and how short that is of
// what's still to make once the days made are taken off. Guests, custom
// colors and colorways not in My Stash have needs only.

import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
import { gramsInStash } from '#lib/stash/amounts.js';
import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
import { myStash, type StashEntry } from '#lib/storage/stash.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';
import { STASH_ON } from '#lib/utils/stash-actions.js';
import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
import {
  needKey,
  shortBy,
  toMake,
  type NeedColor,
  type NeedLine,
} from '#lib/utils/yarn-needed.js';

/** A line with what My Stash holds against it */
export type NeedLineWithStash = NeedLine & {
  /** Grams in My Stash, or null: not in it, no amount, or not signed in */
  inStash: number | null;
  /** How short My Stash (what's left) is of what's still to make, or null when it covers it or isn't compared */
  short: number | null;
  /** The My Stash entry behind inStash, to change its amount in place */
  entry: StashEntry | null;
};

class YarnNeededStashState {
  lines = $derived.by((): NeedLineWithStash[] => {
    const units = yarnNeededState.yarnUnits;
    return (yarnNeededState.result?.lines ?? []).map((line) => {
      const entry =
        STASH_ON && line.inCatalog
          ? myStash.entryFor({
              brandId: line.brandId ?? '',
              yarnId: line.yarnId ?? '',
              hex: line.hex ?? '',
              name: line.name ?? '',
            })
          : null;
      const yarn = catalogYarnInfo(line.brandId ?? '', line.yarnId ?? '');
      const own = skeinSizeOf(
        preferences.value.skeinSizes,
        line.brandId ?? '',
        line.yarnId ?? '',
      );
      const inStash = entry ? gramsInStash(entry, yarn, own) : null;
      return {
        ...line,
        inStash,
        short: shortBy(toMake(line), inStash, units),
        entry,
      };
    });
  });

  /** A color's line, by its gauge color */
  lineFor(color: NeedColor): NeedLineWithStash | undefined {
    const key = needKey(color);
    return this.lines.find((line) => line.key === key);
  }
}

export const yarnNeededStash = new YarnNeededStashState();
