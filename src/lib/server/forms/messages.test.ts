import { describe, expect, it, vi } from 'vitest';
import { createTestD1 } from '#lib/server/test-d1.js';
import {
  emailFormMessages,
  formEmailSender,
  parseFormMessage,
  saveFormMessage,
  type FormMessage,
} from './messages';

const request = {
  form: 'yarn-request',
  brandName: ' Red Heart ',
  yarnName: 'Super Saver',
  colorway: 'Petal Pink',
  webAddress: 'https://example.test/yarn',
  comments: 'Thanks',
  email: 'a@example.test',
};
const correction = {
  ...request,
  form: 'yarn-correction',
  colorway: 'Plum (#78194f)',
  problem: 'color',
  comments: 'It’s darker',
};
const parsed = (input: unknown, fromApp = false) => {
  const result = parseFormMessage(input, fromApp);
  if (!result.ok) throw new Error(result.message);
  return result.message;
};
const accepted = (input: unknown) => parseFormMessage(input, false).ok;

describe('parseFormMessage', () => {
  it('writes a request’s email, with the colorway on its own line', () => {
    expect(parsed(request)).toEqual({
      subject: 'Yarn Request: Red Heart - Super Saver',
      email: 'a@example.test',
      body: [
        'Brand Name: Red Heart',
        'Yarn Name: Super Saver',
        'Colorway: Petal Pink',
        'Web Address: https://example.test/yarn',
        '',
        'Thanks',
        '',
        '(Sent from the website)',
      ].join('\n'),
    });
    expect(parsed({ ...request, colorway: '' }).body).not.toContain('Colorway');
  });

  it('says what’s wrong in a correction', () => {
    const message = parsed(correction, true);
    expect(message.subject).toBe(
      'Yarn Correction: color, Red Heart - Super Saver',
    );
    expect(message.body).toContain('What’s Wrong: The color looks wrong');
    expect(message.body).toContain('(Sent from the iPhone app)');
  });

  it('needs what’s wrong, and the words unless it’s no longer listed', () => {
    expect(accepted({ ...correction, problem: '' })).toBe(false);
    expect(accepted({ ...correction, comments: '' })).toBe(false);
    expect(
      accepted({ ...correction, comments: '', problem: 'not-listed' }),
    ).toBe(true);
  });

  it('refuses missing names, a bad address or email, and unknown forms', () => {
    for (const bad of [
      { brandName: '' },
      { yarnName: ' ' },
      { webAddress: 'example' },
      { webAddress: 'javascript:alert(1)' },
      { email: 'a@example.test, b@example.test' },
      { form: 'other' },
    ])
      expect(accepted({ ...request, ...bad })).toBe(false);
    expect(accepted(null)).toBe(false);
  });

  it('keeps a subject on one line', () => {
    expect(parsed({ ...request, yarnName: 'A\r\nBcc: x' }).subject).toBe(
      'Yarn Request: Red Heart - A Bcc: x',
    );
  });

  it('lists the weather feedback’s filled-in answers', () => {
    const message = parsed({
      form: 'weather-feedback',
      answers: { comments: 'Off by a day', name: '', email: 'a@example.test' },
    });
    expect(message.body).toBe(
      'comments:\nOff by a day\n\nemail:\na@example.test',
    );
    expect(message.email).toBe('a@example.test');
    expect(accepted({ form: 'weather-feedback', answers: {} })).toBe(false);
  });
});

describe('saving and emailing', () => {
  it('emails a saved message once, and tries a failed one again later', async () => {
    const { d1 } = createTestD1();
    const send = vi.fn<(m: FormMessage) => Promise<void>>();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await saveFormMessage(d1, parsed(request), 1);
    send.mockRejectedValueOnce(new Error('down'));
    await emailFormMessages(d1, send);
    expect(send).toHaveBeenCalledTimes(1);

    await saveFormMessage(d1, parsed(correction), 2);
    await emailFormMessages(d1, send);
    expect(send.mock.calls.slice(1).map(([m]) => m.subject)).toEqual([
      'Yarn Correction: color, Red Heart - Super Saver',
      'Yarn Request: Red Heart - Super Saver',
    ]);
    await emailFormMessages(d1, send);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('deletes long-emailed messages, never ones not emailed', async () => {
    const { d1 } = createTestD1();
    await saveFormMessage(d1, parsed(request), 1);
    await emailFormMessages(d1, async () => {}, 1);
    await saveFormMessage(d1, parsed(correction), 2);
    await saveFormMessage(d1, parsed(request), Date.now());
    const { results } = await d1
      .prepare('select "createdAt" from "formMessage" order by 1')
      .all<{ createdAt: number }>();
    expect(results).toHaveLength(2);
    expect(results[0].createdAt).toBe(2);
  });
});

describe('formEmailSender', () => {
  it('sends through Cloudflare, replies going to the person', async () => {
    const send = vi.fn();
    const sender = formEmailSender({
      env: {
        FORM_EMAIL: { send },
        FORMS_TO: 'owner@example.test',
        FORMS_FROM: 'forms@example.test',
      },
    } as unknown as App.Platform);
    await sender!(parsed(request));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@example.test',
        replyTo: 'a@example.test',
        subject: 'Yarn Request: Red Heart - Super Saver',
      }),
    );
  });

  it('is null where email isn’t set up', () => {
    expect(formEmailSender(undefined)).toBeNull();
    expect(formEmailSender({ env: {} } as App.Platform)).toBeNull();
  });
});
