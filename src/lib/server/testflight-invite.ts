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
// uses the website on an iPhone or iPad, has 2 or more projects or palettes
// changed in the last 60 days, and isn't signed in to the app already. Asked
// for once per page load by TestFlightInvite.svelte; dismissing it is the
// synced `testFlightInvite` preference.
//
// iPhone or iPad: a browser session whose user agent says so (iPadOS Safari
// usually says Macintosh, so most iPads are missed). The app's own sessions
// are made without a request, so they keep an empty user agent.

import type { D1Database } from '@cloudflare/workers-types';

export const TESTFLIGHT_URL = 'https://testflight.apple.com/join/8BaYzhH7';

const RECENT_DAYS = 60;
const MIN_ITEMS = 2;

export async function isTestFlightCandidate(
  db: D1Database,
  userId: string,
  now = Date.now(),
): Promise<boolean> {
  const since = now - RECENT_DAYS * 24 * 60 * 60 * 1000;
  const row = await db
    .prepare(
      `select
        exists (select 1 from "session" where "userId" = ?1
          and ("userAgent" like '%iPhone%' or "userAgent" like '%iPad%')) as "ios",
        exists (select 1 from "session" where "userId" = ?1
          and coalesce("userAgent", '') = '') as "app",
        (select count(*) from "project" where "userId" = ?1
          and "deletedAt" is null and "serverUpdatedAt" >= ?2)
        + (select count(*) from "palette" where "userId" = ?1
          and "deletedAt" is null and "purgedAt" is null and "updatedAt" >= ?2) as "items"`,
    )
    .bind(userId, since)
    .first<{ ios: number; app: number; items: number }>();
  return !!row && !!row.ios && !row.app && row.items >= MIN_ITEMS;
}
