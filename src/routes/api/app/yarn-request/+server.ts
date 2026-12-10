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

// POST { kind?, brandName, yarnName, webAddress, otherComments?, email? }:
// the iOS app's Request a Yarn and Suggest a Correction. Sent on to the same
// form service as the website's /yarn-search-request form. At most
// YARN_REQUESTS_PER_IP an hour from one IP address (a hash, never the address).

import { PUBLIC_YARN_SEARCH_REQUEST_FORM_LINK } from '$app/env/public';
import type { RequestHandler } from './$types';

export const prerender = false;

const PRIVATE = { 'Cache-Control': 'private, no-store' };

const failure = (status: number, code: string, message: string) =>
  Response.json({ code, message }, { status, headers: PRIVATE });

export const POST: RequestHandler = async (event) => {
  if (!PUBLIC_YARN_SEARCH_REQUEST_FORM_LINK)
    return failure(503, 'UNAVAILABLE', 'Yarn requests can’t be sent right now');

  const { parseYarnRequest, sendYarnRequest, YARN_REQUESTS_PER_IP } =
    await import('#lib/server/yarn-request.js');
  const parsed = parseYarnRequest(await event.request.json().catch(() => null));
  if (!parsed.ok) return failure(400, 'INVALID_REQUEST', parsed.message);

  const { getPlatform } = await import('#lib/server/cloudflare.js');
  const db = getPlatform()?.env?.DB;
  const ip = event.request.headers.get('cf-connecting-ip');
  if (db && ip) {
    const { allowIpRequest } =
      await import('#lib/server/auth/code-request-limit.js');
    if (!(await allowIpRequest(db, 'yarn-request', ip, YARN_REQUESTS_PER_IP)))
      return failure(
        429,
        'TOO_MANY_REQUESTS',
        'That’s a lot of requests at once. Try again in an hour',
      );
  }

  const sent = await sendYarnRequest(
    PUBLIC_YARN_SEARCH_REQUEST_FORM_LINK,
    parsed.request,
    event.url.origin,
  );
  if (!sent)
    return failure(502, 'NOT_SENT', 'It couldn’t be sent. Try again later');
  return Response.json({ sent: true }, { status: 201, headers: PRIVATE });
};
