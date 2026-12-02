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
// with how much of it My Stash holds, and how short that is. Guests, custom
// colors and colorways not in My Stash have needs only.

import { yarnNeededState } from '#lib/state/yarn-needed.svelte.js';
import { gramsInStash, skeinLineFor } from '#lib/stash/amounts.js';
import { skeinSizeOf } from '#lib/stash/skein-sizes.js';
import { myStash, type StashEntry } from '#lib/storage/stash.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';
import { STASH_ON } from '#lib/utils/stash-actions.js';
import { catalogYarnInfo } from '#lib/utils/stash-yarn.js';
import {
  needKey,
  shortBy,
  type NeedColor,
  type NeedLine,
} from '#lib/utils/yarn-needed.js';

/** A line with what My Stash holds against it */
export type NeedLineWithStash = NeedLine & {
  /** Grams in My Stash, or null: not in it, no amount, or not signed in */
  inStash: number | null;
  /** How short My Stash is by the figure shown, or null when it covers it or isn't compared */
  short: number | null;
  /** The My Stash entry behind inStash, to change its amount in place */
  entry: StashEntry | null;
  /** The skein size the grams rest on, for an amount in skeins, m or yd, and where it came from; null otherwise */
  skeinLine: { text: string; source: 'own' | 'yarn' | 'default' } | null;
};

class YarnNeededStashState {
  lines = $derived.by((): NeedLineWithStash[] => {
    const units = preferences.value.units ?? 'metric';
    return (yarnNeededState.result?.lines ?? []).map((line) => {
      const entry =
        STASH_ON && myStash.signedIn && line.inCatalog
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
        short: shortBy(line.padded, inStash, units),
        entry,
        skeinLine: entry ? skeinLineFor(entry, yarn, own, units) : null,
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
