import { describe, expect, it, vi } from 'vitest';
import {
  formServiceBody,
  parseYarnRequest,
  sendYarnRequest,
} from './yarn-request';

const valid = {
  brandName: ' Cascade ',
  yarnName: '220',
  webAddress: 'https://cascadeyarns.com/220',
};

describe('parseYarnRequest', () => {
  it('takes a new-yarn request, trimmed', () => {
    const parsed = parseYarnRequest(valid);
    expect(parsed).toEqual({
      ok: true,
      request: {
        kind: 'new',
        brandName: 'Cascade',
        yarnName: '220',
        webAddress: 'https://cascadeyarns.com/220',
        otherComments: '',
        email: null,
      },
    });
  });

  it('keeps a correction and an email', () => {
    const parsed = parseYarnRequest({
      ...valid,
      kind: 'correction',
      otherComments: 'Wrong blue',
      email: 'a@example.test',
    });
    expect(parsed.ok && parsed.request.kind).toBe('correction');
    expect(parsed.ok && parsed.request.email).toBe('a@example.test');
  });

  it('refuses missing names, a bad address or email', () => {
    expect(parseYarnRequest({ ...valid, brandName: '' }).ok).toBe(false);
    expect(parseYarnRequest({ ...valid, yarnName: ' ' }).ok).toBe(false);
    expect(parseYarnRequest({ ...valid, webAddress: 'cascade' }).ok).toBe(
      false,
    );
    expect(
      parseYarnRequest({ ...valid, webAddress: 'javascript:alert(1)' }).ok,
    ).toBe(false);
    expect(parseYarnRequest({ ...valid, email: 'nope' }).ok).toBe(false);
    expect(parseYarnRequest(null).ok).toBe(false);
  });
});

const SITE = 'https://temperature-blanket.com';

describe('sendYarnRequest', () => {
  it("posts to FormSubmit's JSON endpoint as the site, and checks its answer", async () => {
    const parsed = parseYarnRequest(valid);
    if (!parsed.ok) throw new Error('invalid');
    const fetcher = vi.fn(async () =>
      Response.json({ success: 'true' }, { status: 200 }),
    );
    expect(
      await sendYarnRequest(
        'https://formsubmit.co/abc',
        parsed.request,
        SITE,
        fetcher,
      ),
    ).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe('https://formsubmit.co/ajax/abc');
    expect(init.headers).toMatchObject({
      Origin: SITE,
      Referer: `${SITE}/yarn-search-request`,
    });
    expect(
      await sendYarnRequest(
        'https://formsubmit.co/abc',
        parsed.request,
        SITE,
        async () =>
          Response.json({ success: 'false', message: 'no' }, { status: 200 }),
      ),
    ).toBe(false);
  });

  it('posts the website form fields, marked as from the app', async () => {
    const parsed = parseYarnRequest({ ...valid, email: 'a@example.test' });
    if (!parsed.ok) throw new Error('invalid');
    const fetcher = vi.fn(async () => new Response('{}', { status: 200 }));
    expect(
      await sendYarnRequest(
        'https://form.test/x',
        parsed.request,
        SITE,
        fetcher,
      ),
    ).toBe(true);
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      brandName: 'Cascade',
      email: 'a@example.test',
      source: 'iOS app',
    });
    expect(formServiceBody(parsed.request)._subject).toContain('iOS');
  });

  it('says when the service refuses or is unreachable', async () => {
    const parsed = parseYarnRequest(valid);
    if (!parsed.ok) throw new Error('invalid');
    expect(
      await sendYarnRequest(
        'https://form.test/x',
        parsed.request,
        SITE,
        async () => new Response('', { status: 500 }),
      ),
    ).toBe(false);
    expect(
      await sendYarnRequest(
        'https://form.test/x',
        parsed.request,
        SITE,
        async () => {
          throw new Error('offline');
        },
      ),
    ).toBe(false);
  });
});
