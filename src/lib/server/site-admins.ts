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

// The site's admins, who triage gallery reports (/gallery/reports): signed in
// with an account whose verified email is in the SITE_ADMINS secret
// (comma-separated).

import type { RequestEvent } from '@sveltejs/kit';
import type { D1Database } from '@cloudflare/workers-types';
import { optionalAccount } from '#lib/server/auth/index.js';
import { getPlatform } from '#lib/server/cloudflare.js';

const PRIVATE = { 'Cache-Control': 'private, no-store' };

/** Whether this account is an admin: its verified email is listed */
export function isSiteAdmin(
  user: { email: string; emailVerified?: boolean } | null | undefined,
  admins: string | undefined,
): boolean {
  if (!user?.email || user.emailVerified === false || !admins) return false;
  const email = user.email.trim().toLowerCase();
  return admins
    .split(',')
    .map((admin) => admin.trim().toLowerCase())
    .some((admin) => admin && admin === email);
}

/** The database, for an admin; else a 401 (signed out) or 403 Response */
export async function requireSiteAdmin(
  event: RequestEvent,
): Promise<{ db: D1Database } | Response> {
  const env = getPlatform()?.env;
  const user = await optionalAccount(event);
  if (!user)
    return Response.json(
      { code: 'NOT_SIGNED_IN', message: 'Not signed in' },
      { status: 401, headers: PRIVATE },
    );
  if (!env?.DB || !isSiteAdmin(user, env.SITE_ADMINS))
    return Response.json(
      { code: 'NOT_ADMIN', message: 'Only the site’s admins can do this' },
      { status: 403, headers: PRIVATE },
    );
  return { db: env.DB };
}
