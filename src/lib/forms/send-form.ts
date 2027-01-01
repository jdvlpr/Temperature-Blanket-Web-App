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

import { TURNSTILE_HEADER } from '#lib/utils/turnstile.js';

/**
 * Sends a form to /api/forms, with a token from the page's Turnstile. Returns
 * null once it's sent, or what to tell the person (they can then email it
 * instead).
 */
export async function sendForm(
  body: Record<string, unknown>,
  turnstile: { getToken: () => Promise<string> } | undefined,
): Promise<string | null> {
  let token: string;
  try {
    token = (await turnstile?.getToken()) ?? '';
  } catch {
    return 'The check that you’re not a robot didn’t work. Try again.';
  }
  try {
    const response = await fetch('/api/forms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [TURNSTILE_HEADER]: token,
      },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    const answer = await response.json().catch(() => null);
    return answer?.message
      ? `${answer.message}.`
      : 'It couldn’t be sent. Try again later.';
  } catch {
    return 'It couldn’t be sent. Are you online?';
  }
}
