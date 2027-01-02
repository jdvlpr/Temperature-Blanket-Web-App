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

import CorrectionDialog from '#lib/components/modals/CorrectionDialog.svelte';
import { dialog } from '#lib/state/page-state.svelte.js';
import type { Color } from '#lib/types/yarn-types.js';

const TITLE = 'Suggest a Correction';

/**
 * Suggest a Correction for one colorway, in a dialog. Over an open dialog
 * (Choose Colorways, say) it shows in that dialog's place with Back, which
 * returns to it just as it was, as Link Unavailable does.
 */
export function openCorrection(
  colorway: Color,
  opener: HTMLElement | null = null,
) {
  if (dialog.opened && dialog.type === 'component')
    dialog.showOver(
      {
        title: TITLE,
        ref: CorrectionDialog,
        props: { colorway, onclose: () => dialog.hideHelp() },
      },
      opener,
    );
  else
    dialog.trigger({
      type: 'component',
      component: {
        ref: CorrectionDialog,
        props: { colorway, onclose: () => dialog.close() },
      },
      options: { title: TITLE },
    });
}
