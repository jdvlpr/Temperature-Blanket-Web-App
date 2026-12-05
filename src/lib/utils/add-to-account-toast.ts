// Copyright (c) 2026, Thomas (https://github.com/jdvlpr)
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

import { toast } from '#lib/state/page-state.svelte.js';

/**
 * Adds the open project or palette, saved only in this browser, to the
 * signed-in account, and says how that went (SaveStatus, SaveNote)
 */
export async function addToAccountWithToast(add: () => Promise<void>) {
  try {
    await add();
    toast.trigger({
      message: 'Added to your account. It’ll show up on your other devices.',
      category: 'success',
    });
  } catch (e) {
    console.warn("Can't add it to the account", { e });
    toast.trigger({
      message: 'Unable to add it to your account. Try again.',
      category: 'error',
    });
  }
}
