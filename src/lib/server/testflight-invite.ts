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

// Who's invited to try the iPhone app's test version (TestFlight): someone who
// uses the website on an iPhone or iPad and isn't signed in to the app already.
// Asked for once per page load by TestFlightInvite.svelte; dismissing it is the
// synced `testFlightInvite` preference.
//
// iPhone or iPad: a browser session whose user agent says so, or the browser
// asking right now says it's an iPad (iPadOS Safari calls itself a Mac, so the
// page tells by its touch screen). The app's own sessions are made without a
// request, so they keep an empty user agent.

import type { D1Database } from '@cloudflare/workers-types';

export const TESTFLIGHT_URL = 'https://testflight.apple.com/join/8BaYzhH7';

export async function isTestFlightCandidate(
  db: D1Database,
  userId: string,
  onIPadNow = false,
): Promise<boolean> {
  const row = await db
    .prepare(
      `select
        exists (select 1 from "session" where "userId" = ?1
          and ("userAgent" like '%iPhone%' or "userAgent" like '%iPad%')) as "ios",
        exists (select 1 from "session" where "userId" = ?1
          and coalesce("userAgent", '') = '') as "app"`,
    )
    .bind(userId)
    .first<{ ios: number; app: number }>();
  return !!row && (!!row.ios || onIPadNow) && !row.app;
}
