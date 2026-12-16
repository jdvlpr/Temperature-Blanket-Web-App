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

// The note that the iPhone and iPad app is on the App Store, for whoever the
// server says ($lib/server/app-note): asked once per account and page load by
// AppStoreNote.svelte, the note at the top of the page. It waits until
// AccountSync has checked whether to welcome the account or offer this
// browser's items to it, and skips a page load that showed either.

import { preferences } from '#lib/storage/preferences.svelte.js';

export type AppNote = { admin: boolean };

/** Whether the signed-in person gets the note, or null when not (or not known yet) */
export const appNote: { value: AppNote | null } = $state({ value: null });

/**
 * Signing in's own dialogs (AccountSync): `checkedFor`, the account checked
 * this page load; `shown`, a welcome or "Add to your account?" (or a return
 * from it, as from connecting Ravelry) was in this page load
 */
export const signInSetup = $state({
  checkedFor: null as string | null,
  shown: false,
});

/** AccountSync has checked `userId`'s sign-in dialogs, and `shown` says whether it showed one */
export function setupChecked(userId: string, shown: boolean) {
  signInSetup.checkedFor = userId;
  if (shown) signInSetup.shown = true;
}

/** This page load is part of signing in's dialogs: the note waits for the next */
export function setupShown() {
  signInSetup.shown = true;
}

const asked: Record<string, Promise<AppNote | null>> = {};

/** The note for `userId`, asked of the server once per page load */
export function askAppNote(userId: string): Promise<AppNote | null> {
  return (asked[userId] ??= ask());
}

async function ask(): Promise<AppNote | null> {
  try {
    const response = await fetch('/api/account/app-note');
    if (!response.ok) return null;
    const body = await response.json();
    return body?.note === true ? { admin: body.admin === true } : null;
  } catch {
    return null;
  }
}

/** The note is done with: closed, or followed. An admin's comes back next page load */
export function closeAppNote() {
  if (!appNote.value?.admin) preferences.value.appStoreNote = 'closed';
}
