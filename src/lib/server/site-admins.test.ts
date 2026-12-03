import { describe, expect, it } from 'vitest';
import { isSiteAdmin } from './site-admins';

describe('isSiteAdmin', () => {
  const admins = ' Ada@Example.test , bo@example.test ';

  it('is a listed, verified email, in any case', () => {
    expect(
      isSiteAdmin({ email: 'ada@example.test', emailVerified: true }, admins),
    ).toBe(true);
    expect(isSiteAdmin({ email: 'BO@example.test' }, admins)).toBe(true);
  });

  it('is nobody else, and nobody without the list', () => {
    expect(isSiteAdmin({ email: 'cy@example.test' }, admins)).toBe(false);
    expect(
      isSiteAdmin({ email: 'ada@example.test', emailVerified: false }, admins),
    ).toBe(false);
    expect(isSiteAdmin({ email: 'ada@example.test' }, undefined)).toBe(false);
    expect(isSiteAdmin({ email: '' }, ',')).toBe(false);
    expect(isSiteAdmin(null, admins)).toBe(false);
  });
});
