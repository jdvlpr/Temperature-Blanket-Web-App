import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/server/auth/index.js', () => ({
  requireAccount: async () => ({ auth: {}, user: { id: 'u1' } }),
}));
vi.mock('#lib/server/cloudflare.js', () => ({
  getPlatform: () => ({ env: { DB: {} } }),
}));
vi.mock('#lib/server/auth/settings.js', () => ({
  readAuthSettings: () => ({ status: 'ready', settings: { ravelry: {} } }),
}));

const { requireRavelry } = await import('./index');

const event = (headers: Record<string, string>) =>
  ({
    request: new Request('https://example.test/', { headers }),
  }) as RequestEvent;

describe('requireRavelry', () => {
  it('hands Better Auth the iPhone app’s bearer token as its session cookie', async () => {
    const ctx = await requireRavelry(
      event({ authorization: 'Bearer abc123.c2lnbmVk' }),
    );
    if (ctx instanceof Response) throw new Error('expected a context');
    expect(ctx.headers.get('authorization')).toBeNull();
    expect(ctx.headers.get('cookie')).toContain(
      'tb.session_token=abc123.c2lnbmVk',
    );
  });

  it('keeps a browser’s cookies as they are', async () => {
    const ctx = await requireRavelry(event({ cookie: 'tb.session_token=x' }));
    if (ctx instanceof Response) throw new Error('expected a context');
    expect(ctx.headers.get('cookie')).toBe('tb.session_token=x');
  });
});
