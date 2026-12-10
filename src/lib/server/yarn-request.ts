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

// Yarn requests from the iOS app (Request a Yarn, Suggest a Correction): the
// same fields as the website's /yarn-search-request form, sent on to the same
// form service, so they arrive in the same inbox.

/** Requests from one IP address an hour, at most */
export const YARN_REQUESTS_PER_IP = 10;
export const YARN_REQUEST_NAME_MAX = 200;
export const YARN_REQUEST_ADDRESS_MAX = 2000;
export const YARN_REQUEST_COMMENTS_MAX = 2000;
export const YARN_REQUEST_EMAIL_MAX = 254;

export type YarnRequestKind = 'new' | 'correction';

export type YarnRequest = {
  kind: YarnRequestKind;
  brandName: string;
  yarnName: string;
  webAddress: string;
  otherComments: string;
  email: string | null;
};

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

const isWebAddress = (text: string) => {
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

/** A request from the body the app sent, or why it isn't one */
export function parseYarnRequest(
  body: unknown,
): { ok: true; request: YarnRequest } | { ok: false; message: string } {
  const input = (body ?? {}) as Record<string, unknown>;
  const kind: YarnRequestKind =
    input.kind === 'correction' ? 'correction' : 'new';
  const brandName = text(input.brandName);
  const yarnName = text(input.yarnName);
  const webAddress = text(input.webAddress);
  const otherComments = text(input.otherComments);
  const email = text(input.email);

  if (!brandName) return { ok: false, message: 'Add the brand name' };
  if (!yarnName) return { ok: false, message: 'Add the yarn name' };
  if (
    brandName.length > YARN_REQUEST_NAME_MAX ||
    yarnName.length > YARN_REQUEST_NAME_MAX
  )
    return { ok: false, message: 'That name is too long' };
  if (!webAddress) return { ok: false, message: 'Add the web address' };
  if (webAddress.length > YARN_REQUEST_ADDRESS_MAX || !isWebAddress(webAddress))
    return { ok: false, message: 'That web address doesn’t look right' };
  if (otherComments.length > YARN_REQUEST_COMMENTS_MAX)
    return { ok: false, message: 'Those comments are too long' };
  if (email && (email.length > YARN_REQUEST_EMAIL_MAX || !isEmail(email)))
    return { ok: false, message: 'That email address doesn’t look right' };

  return {
    ok: true,
    request: {
      kind,
      brandName,
      yarnName,
      webAddress,
      otherComments,
      email: email || null,
    },
  };
}

/** The JSON the form service gets: the website form's fields, marked as from the app */
export function formServiceBody(request: YarnRequest): Record<string, string> {
  const body: Record<string, string> = {
    brandName: request.brandName,
    yarnName: request.yarnName,
    webAddress: request.webAddress,
    otherComments: request.otherComments,
    requestType: request.kind === 'correction' ? 'Correction' : 'New yarn',
    source: 'iOS app',
    _subject:
      request.kind === 'correction'
        ? 'Yarn Correction (iOS app)'
        : 'Yarn Search Request Response (iOS app)',
  };
  if (request.email) {
    body.email = request.email;
    body._replyto = request.email;
  }
  return body;
}

/** FormSubmit's JSON endpoint for a form link (formsubmit.co/<id> → formsubmit.co/ajax/<id>) */
export function formServiceLink(formLink: string): string {
  try {
    const url = new URL(formLink);
    if (url.hostname === 'formsubmit.co' && !url.pathname.startsWith('/ajax/'))
      url.pathname = `/ajax${url.pathname}`;
    return url.toString();
  } catch {
    return formLink;
  }
}

/**
 * Sends a request on to the form service; whether it took it. FormSubmit
 * refuses posts without a web page's Referer, and answers 200 with
 * `success: "false"` when it refuses, so both are sent and checked.
 */
export async function sendYarnRequest(
  formLink: string,
  request: YarnRequest,
  siteOrigin: string,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await fetcher(formServiceLink(formLink), {
      method: 'POST',
      body: JSON.stringify(formServiceBody(request)),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: siteOrigin,
        Referer: `${siteOrigin}/yarn-search-request`,
      },
    });
    if (!response.ok) return false;
    const answer = (await response.json().catch(() => null)) as {
      success?: unknown;
    } | null;
    return !(answer?.success === false || answer?.success === 'false');
  } catch {
    return false;
  }
}
