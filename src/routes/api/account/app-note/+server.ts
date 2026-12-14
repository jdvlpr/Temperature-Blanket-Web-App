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

// Whether to show the signed-in person the note that the app is on the App
// Store (see $lib/server/app-note).
//
//   GET → { note: boolean, admin?: true }
//
// The site's admins always see it, to check it as others will.

import type { RequestHandler } from './$types';

export const prerender = false;

const NO_STORE = { 'Cache-Control': 'no-store' };

export const GET: RequestHandler = async (event) => {
  const { requireAccount } = await import('#lib/server/auth/index.js');
  const { getPlatform } = await import('#lib/server/cloudflare.js');
  const { isAppNoteCandidate } = await import('#lib/server/app-note.js');
  const { isSiteAdmin } = await import('#lib/server/site-admins.js');

  const account = await requireAccount(event);
  if (account instanceof Response) return account;
  const env = getPlatform()?.env;
  if (!env?.DB) return Response.json({ note: false }, { headers: NO_STORE });

  if (isSiteAdmin(account.user, env.SITE_ADMINS))
    return Response.json({ note: true, admin: true }, { headers: NO_STORE });
  const note = await isAppNoteCandidate(env.DB, account.user.id);
  return Response.json({ note }, { headers: NO_STORE });
};
