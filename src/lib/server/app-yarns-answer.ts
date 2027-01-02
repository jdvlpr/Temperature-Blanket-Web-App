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

// Answers /api/app/yarns-v1 and yarns-v2: the yarn catalog for the iPhone app
// (shapes in app-yarns.ts).
// Only the app gets it: requests without its key (APP_YARNS_KEY) get a 404,
// there are no CORS headers, and one IP address gets APP_YARNS_PER_IP downloads
// an hour.
// The public yarn API is /api/yarn-colorways.
// An If-None-Match naming the current ETag gets an empty 304.

import { version } from '$app/env';
import { getPlatform } from '#lib/server/cloudflare.js';
import {
  APP_KEY_HEADER,
  APP_YARNS_PER_IP,
  appKeyMatches,
  appYarnCatalogResponse,
  etagMatches,
  type AppYarnsShape,
} from '#lib/server/app-yarns.js';

const PRIVATE = { 'Cache-Control': 'private, no-store' };

export async function answerAppYarns(
  request: Request,
  shape: AppYarnsShape,
): Promise<Response> {
  const env = getPlatform()?.env;
  if (!appKeyMatches(request.headers.get(APP_KEY_HEADER), env?.APP_YARNS_KEY))
    return new Response('Not found', { status: 404, headers: PRIVATE });

  const { body, etag } = await appYarnCatalogResponse(version, shape);
  const headers = { ...PRIVATE, ETag: etag };
  if (etagMatches(request.headers.get('if-none-match'), etag))
    return new Response(null, { status: 304, headers });

  // Only downloads count (a D1 write each), not the daily checks answered 304
  const ip = request.headers.get('cf-connecting-ip');
  // No address under plain vite dev
  if (ip && env?.DB) {
    const { allowIpRequest } =
      await import('#lib/server/auth/code-request-limit.js');
    if (!(await allowIpRequest(env.DB, 'app-yarns', ip, APP_YARNS_PER_IP)))
      return new Response('Too many requests', {
        status: 429,
        headers: { ...PRIVATE, 'Retry-After': '3600' },
      });
  }
  return new Response(body, {
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
}
