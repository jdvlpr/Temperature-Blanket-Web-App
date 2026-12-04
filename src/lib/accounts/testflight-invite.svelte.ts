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

// The invite to try the iPhone app's test version (TestFlight), for whoever the
// server says ($lib/server/testflight-invite): asked once per account and page
// load by TestFlightInvite.svelte (the note at the top of the page), and shown
// too by the sidebar's card, which stays after the note is closed.

import { dialog } from '#lib/state/page-state.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';

export type Invite = { url: string; admin: boolean };

/** The signed-in person's invite, or null when there's none (or not known yet) */
export const testFlightInvite: { value: Invite | null } = $state({
  value: null,
});

const asked: Record<string, Promise<Invite | null>> = {};

/** The invite for `userId`, asked of the server once per page load */
export function askTestFlightInvite(userId: string): Promise<Invite | null> {
  return (asked[userId] ??= ask());
}

async function ask(): Promise<Invite | null> {
  try {
    const response = await fetch(
      `/api/account/testflight-invite${isMacLikeIPad() ? '?ipad=1' : ''}`,
    );
    if (!response.ok) return null;
    const body = await response.json();
    return body?.invite && typeof body.url === 'string'
      ? { url: body.url, admin: body.admin === true }
      : null;
  } catch {
    return null;
  }
}

/** iPadOS Safari says it's a Mac; a touch screen gives it away */
function isMacLikeIPad() {
  return (
    typeof navigator !== 'undefined' &&
    /Macintosh/.test(navigator.userAgent) &&
    navigator.maxTouchPoints > 1
  );
}

/** The note at the top of the page is done with: closed, or followed */
export function closeTestFlightNote() {
  if (!testFlightInvite.value?.admin)
    preferences.value.testFlightInvite = 'closed';
}

/** The invite in a dialog, from the sidebar's card */
export async function openTestFlightInvite() {
  const invite = testFlightInvite.value;
  if (!invite) return;
  const { default: TestFlightInviteDialog } =
    await import('#lib/components/modals/TestFlightInviteDialog.svelte');
  dialog.trigger({
    type: 'component',
    component: { ref: TestFlightInviteDialog, props: { url: invite.url } },
    options: { title: 'Try the new iPhone app early', size: 'small' },
  });
}
