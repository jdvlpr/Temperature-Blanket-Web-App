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

// Who sees the note that the app is on the App Store (AppStoreNote.svelte, at
// the top of the page until closed or followed, which the synced
// `appStoreNote` preference remembers): a signed-in person who hasn't signed in
// to the app. The app's own sessions are made without a request, so they keep
// an empty user agent; a browser's never does.

import type { D1Database } from '@cloudflare/workers-types';

/** Whether `userId` has never signed in to the app (or has signed out of it everywhere) */
export async function isAppNoteCandidate(
  db: D1Database,
  userId: string,
): Promise<boolean> {
  const row = await db
    .prepare(
      `select exists (select 1 from "session" where "userId" = ?1
        and coalesce("userAgent", '') = '') as "app"`,
    )
    .bind(userId)
    .first<{ app: number }>();
  return !!row && !row.app;
}
