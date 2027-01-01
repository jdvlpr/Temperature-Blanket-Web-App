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

// What the forms send (/api/forms): each message is saved, then emailed to the
// site's owner with Cloudflare Email Sending (locally, to the dev outbox). Email
// that fails is tried again with the next message, so nothing is lost.

import type { D1Database, SendEmail } from '@cloudflare/workers-types';
import {
  COLORWAY_PROBLEMS,
  YARN_REQUEST_MAX,
  yarnRequestSubject,
  yarnRequestText,
  type YarnRequest,
} from '#lib/forms/yarn-request.js';
import { emailConfigProblem, getEmailSender } from '#lib/server/email/index.js';

/** Messages from one IP address an hour, at most */
export const FORM_MESSAGES_PER_IP = 10;
/** An emailed message is deleted after this long */
const KEEP_MS = 180 * 24 * 60 * 60 * 1000;
/** Messages not emailed yet that one new message tries again */
const RETRIES = 5;

const FEEDBACK_FIELDS_MAX = 40;
const FEEDBACK_LENGTH_MAX = 30_000;

export type FormMessage = {
  subject: string;
  body: string;
  email: string | null;
};

export type ParsedForm =
  { ok: true; message: FormMessage } | { ok: false; message: string };

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

const invalid = (message: string): ParsedForm => ({ ok: false, message });

const isEmail = (value: string) =>
  value.length <= YARN_REQUEST_MAX.email &&
  /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(value);

const isWebAddress = (value: string) => {
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

function parseYarn(
  input: Record<string, unknown>,
  kind: YarnRequest['kind'],
  source: string,
): ParsedForm {
  const request: YarnRequest = {
    kind,
    brandName: text(input.brandName),
    yarnName: text(input.yarnName),
    colorway: text(input.colorway),
    webAddress: text(input.webAddress),
    problem: null,
    comments: text(input.comments),
    email: text(input.email),
  };
  if (!request.brandName) return invalid('Add the brand name');
  if (!request.yarnName) return invalid('Add the yarn name');
  if (
    [request.brandName, request.yarnName, request.colorway].some(
      (name) => name.length > YARN_REQUEST_MAX.name,
    )
  )
    return invalid('That name is too long');
  // A correction's address comes from the catalog
  if (!request.webAddress && kind === 'new')
    return invalid('Add the web address');
  if (
    request.webAddress &&
    (request.webAddress.length > YARN_REQUEST_MAX.webAddress ||
      !isWebAddress(request.webAddress))
  )
    return invalid('That web address doesn’t look right');
  if (request.comments.length > YARN_REQUEST_MAX.comments)
    return invalid('That’s too long');
  if (request.email && !isEmail(request.email))
    return invalid('That email address doesn’t look right');
  if (kind === 'correction') {
    const problem = COLORWAY_PROBLEMS.find((p) => p.value === input.problem);
    if (!problem) return invalid('Choose what’s wrong');
    if (problem.required && !request.comments)
      return invalid('Say what’s wrong');
    request.problem = problem.value;
  }
  return {
    ok: true,
    message: {
      subject: yarnRequestSubject(request),
      body: `${yarnRequestText(request)}\n\n(Sent from the ${source})`,
      email: request.email || null,
    },
  };
}

/** Weather Data Feedback: whatever its page asks, each answer under its name */
function parseWeather(input: Record<string, unknown>): ParsedForm {
  const answers = input.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers))
    return invalid('Nothing to send');
  const filled = Object.entries(answers)
    .map(([name, value]) => [name, text(value)])
    .filter(([name, value]) => /^\w{1,60}$/.test(name) && value);
  if (!filled.length) return invalid('Nothing to send');
  const email = text((answers as Record<string, unknown>).email);
  if (email && !isEmail(email))
    return invalid('That email address doesn’t look right');
  const body = filled.map(([name, value]) => `${name}:\n${value}`).join('\n\n');
  if (filled.length > FEEDBACK_FIELDS_MAX || body.length > FEEDBACK_LENGTH_MAX)
    return invalid('That’s too long');
  return {
    ok: true,
    message: { subject: 'Weather Data Feedback', body, email: email || null },
  };
}

/** The email to send for what a form sent, or why it can't be. */
export function parseFormMessage(input: unknown, fromApp: boolean): ParsedForm {
  const body = (input ?? {}) as Record<string, unknown>;
  const source = fromApp ? 'iPhone app' : 'website';
  switch (body.form) {
    case 'yarn-request':
      return parseYarn(body, 'new', source);
    case 'yarn-correction':
      return parseYarn(body, 'correction', source);
    case 'weather-feedback':
      return parseWeather(body);
    default:
      return invalid('Unknown form');
  }
}

export type SendFormEmail = (message: FormMessage) => Promise<void>;

/** Sends a form's email to the site's owner, or null where it isn't set up. */
export function formEmailSender(
  platform: App.Platform | undefined,
): SendFormEmail | null {
  const env = platform?.env;
  const to = env?.FORMS_TO;
  const from = env?.FORMS_FROM;
  if (!to || !from) return null;
  const binding: SendEmail | undefined = env.FORM_EMAIL;
  if (binding)
    return async ({ subject, body, email }) => {
      await binding.send({
        to,
        from: { email: from, name: 'Temperature Blanket Forms' },
        subject,
        text: body,
        ...(email && { replyTo: email }),
      });
    };
  if (emailConfigProblem(env)) return null;
  return ({ subject, body, email }) =>
    getEmailSender(platform).send({
      to,
      subject,
      text: body,
      ...(email && { replyTo: email }),
    });
}

/** Saves a message. Emailed ones past their time are deleted along the way. */
export async function saveFormMessage(
  db: D1Database,
  message: FormMessage,
  now = Date.now(),
): Promise<void> {
  await db.batch([
    db
      .prepare(
        `insert into "formMessage" ("id", "createdAt", "subject", "body", "email") values (?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        now,
        message.subject,
        message.body,
        message.email,
      ),
    db
      .prepare(`delete from "formMessage" where "emailedAt" < ?`)
      .bind(now - KEEP_MS),
  ]);
}

/**
 * Emails the messages not emailed yet, the newest first. Each is claimed before
 * it's sent, so two requests at once don't both send it, and given back if
 * sending fails.
 */
export async function emailFormMessages(
  db: D1Database,
  send: SendFormEmail,
  now = Date.now(),
): Promise<void> {
  const { results } = await db
    .prepare(
      `select "id", "subject", "body", "email" from "formMessage" where "emailedAt" is null order by "createdAt" desc limit ?`,
    )
    .bind(RETRIES + 1)
    .all<FormMessage & { id: string }>();
  for (const { id, ...message } of results) {
    const claimed = await db
      .prepare(
        `update "formMessage" set "emailedAt" = ? where "id" = ? and "emailedAt" is null`,
      )
      .bind(now, id)
      .run();
    if (!claimed.meta.changes) continue;
    try {
      await send(message);
    } catch (e) {
      console.error('A form message wasn’t emailed; it will be tried again', e);
      await db
        .prepare(`update "formMessage" set "emailedAt" = null where "id" = ?`)
        .bind(id)
        .run();
      // Most likely the others would fail too
      return;
    }
  }
}
