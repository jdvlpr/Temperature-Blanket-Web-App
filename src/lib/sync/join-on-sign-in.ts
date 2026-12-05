// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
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

import { hasSignedInHint } from '#lib/accounts/client.js';
import { account } from '#lib/accounts/summary.svelte.js';
import { isThumbnailFrame } from '#lib/storage/thumbnails.js';

/**
 * The project and palette someone was working on signed out, which join the
 * account they sign in to or create (AccountSync), without the "Add to your
 * account?" question that the browser's other projects get. Kept per tab in
 * Session Storage, which lasts through the trip to the sign-in page and back
 * (Google and Apple included). The planner and the Yarn page keep it up to
 * date while open, and clear it when left for anything but signing in.
 */
const KEY = 'tb_join_on_sign_in';

export type OpenGuestItems = { project?: string; palette?: string };

/** Whether no one is (or may be) signed in here */
export const isGuest = () => !account.summary && !hasSignedInHint();

function read(): OpenGuestItems {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

function write(items: OpenGuestItems) {
  try {
    if (items.project || items.palette)
      sessionStorage.setItem(KEY, JSON.stringify(items));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Private browsing: it's offered with the rest instead
  }
}

/**
 * The open project or palette, saved only in this browser, while signed out;
 * null when what's open isn't one. Signed in (or maybe signed in), nothing
 * changes: what's kept is for the sign-in that just happened.
 */
export function setOpenGuestItem(
  kind: keyof OpenGuestItems,
  id: string | null,
) {
  // My Projects' hidden frame opens projects only to draw them
  if (!isGuest() || isThumbnailFrame()) return;
  const items = read();
  if (items[kind] === (id ?? undefined)) return;
  if (id) items[kind] = id;
  else delete items[kind];
  write(items);
}

/** Leaving a page for one that isn't for signing in: it's no longer open */
export function leftPage(kind: keyof OpenGuestItems, to: URL | undefined) {
  if (to && (to.pathname.startsWith('/auth/') || to.pathname === '/account'))
    return;
  setOpenGuestItem(kind, null);
}

/** What was open when signing in, once: then it's forgotten */
export function takeOpenGuestItems(): OpenGuestItems {
  const items = read();
  write({});
  return items;
}
