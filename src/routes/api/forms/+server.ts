// Copyright (c) 2027, Thomas (https://github.com/jdvlpr)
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

// POST { form, ...answers }: the yarn request, Suggest a Correction and Weather
// Data Feedback forms, from the website and the iPhone app (which sends its key,
// as for /api/app/yarns-v1; the website sends a Turnstile token). Saved, then
// emailed to the site's owner (#lib/server/forms/messages.ts). At most
// FORM_MESSAGES_PER_IP an hour from one IP address (a hash, never the address).

import type { RequestHandler } from './$types';

export const prerender = false;

const PRIVATE = { 'Cache-Control': 'private, no-store' };

const failure = (status: number, code: string, message: string) =>
  Response.json({ code, message }, { status, headers: PRIVATE });

const sent = () =>
  Response.json({ sent: true }, { status: 201, headers: PRIVATE });

export const POST: RequestHandler = async ({ request }) => {
  const { getPlatform } = await import('#lib/server/cloudflare.js');
  const platform = getPlatform();
  const db = platform?.env?.DB;
  const {
    emailFormMessages,
    FORM_MESSAGES_PER_IP,
    formEmailSender,
    parseFormMessage,
    saveFormMessage,
  } = await import('#lib/server/forms/messages.js');
  const sendEmail = formEmailSender(platform);
  // Without email set up nobody would read it, so the form offers Email Instead
  if (!db || !sendEmail)
    return failure(503, 'UNAVAILABLE', 'It can’t be sent right now');

  const input = await request.json().catch(() => null);
  // A field people don't see: only a bot fills it in, and isn't told
  if (input?._honey) return sent();

  const { APP_KEY_HEADER, appKeyMatches } =
    await import('#lib/server/app-yarns.js');
  const fromApp = appKeyMatches(
    request.headers.get(APP_KEY_HEADER),
    platform?.env?.APP_YARNS_KEY,
  );
  const parsed = parseFormMessage(input, fromApp);
  if (!parsed.ok) return failure(400, 'INVALID', parsed.message);

  const ip = request.headers.get('cf-connecting-ip');
  const { allowIpRequest } =
    await import('#lib/server/auth/code-request-limit.js');
  // No address under plain vite dev
  if (ip && !(await allowIpRequest(db, 'forms', ip, FORM_MESSAGES_PER_IP)))
    return failure(
      429,
      'TOO_MANY_REQUESTS',
      'That’s a lot at once. Try again in an hour',
    );

  // The app's key stands in for Turnstile, which is a web page's check
  if (!fromApp) {
    const { TURNSTILE_HEADER, verifyTurnstile } =
      await import('#lib/server/turnstile.js');
    const check = await verifyTurnstile({
      token: request.headers.get(TURNSTILE_HEADER),
      secret: platform?.env?.TURNSTILE_SECRET_KEY,
      remoteIp: ip,
    });
    if (check !== 'ok')
      return check === 'rejected'
        ? failure(
            403,
            'TURNSTILE_REJECTED',
            'The check that you’re not a robot didn’t work. Try again',
          )
        : failure(503, 'UNAVAILABLE', 'It can’t be sent right now');
  }

  await saveFormMessage(db, parsed.message);
  // Saved, so it's sent as far as the person is concerned
  platform?.ctx?.waitUntil(
    emailFormMessages(db, sendEmail).catch((e) => console.error(e)),
  );
  return sent();
};
