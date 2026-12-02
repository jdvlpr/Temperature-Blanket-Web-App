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

// Select mode's Actions menu, shared by the finder and a yarn's page in My
// Stash: what the picks become (a palette, a project, a change to My Stash,
// or text to copy). The page says what My Stash offers and runs those itself;
// the rest leave for another page or copy, here.

import type { MoreMenuItem } from '#lib/components/buttons/MoreMenu.svelte';
import {
  hexCodesText,
  messageForCopiedHexes,
  messageForCopiedNames,
  namesText,
  needsPicks,
  paletteReason,
} from '#lib/stash/pick-actions.js';
import { startingPaletteSearch } from '#lib/state/starting-palette.js';
import { toast } from '#lib/state/page-state.svelte.js';
import type { Color } from '#lib/types/yarn-types.js';
import { getYarnPageURL } from '#lib/utils/color-utils.js';
import { resolve } from '$app/paths';
import {
  HashIcon,
  LayoutGridIcon,
  PackageMinusIcon,
  PackagePlusIcon,
  PaletteIcon,
  RulerIcon,
  ScaleIcon,
  TypeIcon,
} from '@lucide/svelte';

export type PickMenuOptions = {
  /** The picks, in the order picked */
  colors: Color[];
  /** My Stash's actions, when there are any to offer (signed in) */
  stash?: {
    /** Add to My Stash (the finder; a yarn's page in My Stash has only what's in it) */
    onadd?: () => void;
    /** How many of the picks are in My Stash; Remove shows when any are */
    inStash: number;
    /** Says "2 of 3 picked are in it" under Remove (when some may not be) */
    showCount?: boolean;
    onremove: () => void;
    /** Set the picks' amounts (a yarn's page in My Stash, where the picks are entries) */
    onsetamount?: () => void;
    /** Set the picks' skein size */
    onsetskein?: () => void;
  };
  /** Leaving for another page: Select ends, with nothing to focus */
  onleave: () => void;
  /** Copied: Select ends */
  oncopied: () => void;
};

/** The picks as a link on the Yarn page: their hex codes in order, with their yarns */
const yarnPageLink = (colors: Color[], origin: string) =>
  getYarnPageURL({ colors, origin });

/** A palette in the Yarn Palette Creator, unsaved, from the picks */
function createPalette(colors: Color[], onleave: () => void) {
  const href = yarnPageLink(colors, '');
  onleave();
  window.location.assign(resolve('/yarn') + href.slice('/yarn'.length));
}

// A new project in the planner with the picks on its Temperature gauge, the
// way the Yarn page's Start a Project with It does it. That one asks to save
// its palette first; the picks aren't a palette yet, so there's nothing to save.
function startProject(colors: Color[], onleave: () => void) {
  const link = yarnPageLink(colors, window.location.origin);
  onleave();
  window.location.assign(resolve('/') + startingPaletteSearch(link));
}

// Writes the clipboard before anything is awaited (Safari wants that), and
// says what was copied. Select ends only if it worked.
async function copy(text: string, message: string, oncopied: () => void) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast.trigger({
      message: 'Unable to copy to clipboard',
      category: 'error',
    });
    return;
  }
  toast.trigger({ message });
  oncopied();
}

export function pickMenuItems({
  colors,
  stash,
  onleave,
  oncopied,
}: PickMenuOptions): MoreMenuItem[] {
  const count = colors.length;
  const none = needsPicks(count);
  const palette = paletteReason(count);
  const pick = (item: MoreMenuItem, reason: string | null): MoreMenuItem =>
    reason ? { ...item, disabled: true, detail: reason } : item;
  const stashItems: MoreMenuItem[] = [];
  if (stash?.onadd) {
    stashItems.push(
      pick(
        {
          value: 'add-stash',
          label: 'Add to My Stash',
          icon: PackagePlusIcon,
          onselect: stash.onadd,
        },
        none,
      ),
    );
  }
  if (stash?.onsetamount) {
    stashItems.push(
      pick(
        {
          value: 'set-amount',
          label: 'Set Amount…',
          icon: ScaleIcon,
          onselect: stash.onsetamount,
        },
        none,
      ),
    );
  }
  if (stash?.onsetskein) {
    stashItems.push(
      pick(
        {
          value: 'set-skein-size',
          label: 'Set Skein Size…',
          icon: RulerIcon,
          onselect: stash.onsetskein,
        },
        none,
      ),
    );
  }
  if (stash?.inStash) {
    stashItems.push({
      value: 'remove-stash',
      label: 'Remove from My Stash',
      icon: PackageMinusIcon,
      detail: stash.showCount
        ? `${stash.inStash.toLocaleString()} of ${count.toLocaleString()} picked ${stash.inStash === 1 ? 'is' : 'are'} in it`
        : undefined,
      onselect: stash.onremove,
    });
  } else if (stash && !stash.onadd) {
    // Nothing picked yet on a page where everything is in My Stash
    stashItems.push(
      pick(
        {
          value: 'remove-stash',
          label: 'Remove from My Stash',
          icon: PackageMinusIcon,
          onselect: stash.onremove,
        },
        none,
      ),
    );
  }
  // My Stash first, then a line
  return [
    ...stashItems,
    pick(
      {
        value: 'create-palette',
        label: 'Create Palette',
        icon: PaletteIcon,
        detail: 'In the Yarn Palette Creator',
        separate: stashItems.length > 0,
        onselect: () => createPalette(colors, onleave),
      },
      palette,
    ),
    pick(
      {
        value: 'start-project',
        label: 'Start a Project with Them',
        icon: LayoutGridIcon,
        detail: 'In the Project Planner, on the Temperature gauge',
        onselect: () => startProject(colors, onleave),
      },
      palette,
    ),
    pick(
      {
        value: 'copy-names',
        label: 'Copy Names',
        icon: TypeIcon,
        separate: true,
        detail: 'Brand, yarn and name, one a line',
        onselect: () =>
          void copy(namesText(colors), messageForCopiedNames(count), oncopied),
      },
      none,
    ),
    pick(
      {
        value: 'copy-hex',
        label: 'Copy Hex Codes',
        icon: HashIcon,
        detail: 'Separated by commas',
        onselect: () =>
          void copy(
            hexCodesText(colors),
            messageForCopiedHexes(count),
            oncopied,
          ),
      },
      none,
    ),
  ];
}
