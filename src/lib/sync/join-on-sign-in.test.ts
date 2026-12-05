import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  summary: null as { id: string } | null,
  hint: false,
  frame: false,
}));

vi.mock('#lib/accounts/client.js', () => ({
  hasSignedInHint: () => state.hint,
}));
vi.mock('#lib/accounts/summary.svelte.js', () => ({
  account: {
    get summary() {
      return state.summary;
    },
  },
}));
vi.mock('#lib/storage/thumbnails.js', () => ({
  isThumbnailFrame: () => state.frame,
}));

import {
  leftPage,
  setOpenGuestItem,
  takeOpenGuestItems,
} from './join-on-sign-in';

const store = new Map<string, string>();
vi.stubGlobal('sessionStorage', {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
});

describe('join on sign-in', () => {
  beforeEach(() => {
    store.clear();
    state.summary = null;
    state.hint = false;
    state.frame = false;
  });

  it('keeps what a guest has open, once', () => {
    setOpenGuestItem('project', 'p1');
    setOpenGuestItem('palette', 'c1');
    expect(takeOpenGuestItems()).toEqual({ project: 'p1', palette: 'c1' });
    expect(takeOpenGuestItems()).toEqual({});
  });

  it('forgets one no longer open', () => {
    setOpenGuestItem('project', 'p1');
    setOpenGuestItem('project', null);
    expect(takeOpenGuestItems()).toEqual({});
  });

  it('signed in (or maybe), leaves it for the sign-in that just happened', () => {
    setOpenGuestItem('project', 'p1');
    state.hint = true;
    setOpenGuestItem('project', null);
    state.summary = { id: 'u1' };
    setOpenGuestItem('project', 'p2');
    expect(takeOpenGuestItems()).toEqual({ project: 'p1' });
  });

  it('keeps it when leaving to sign in, not for other pages', () => {
    setOpenGuestItem('project', 'p1');
    leftPage('project', new URL('https://x.test/auth/sign-in?redirect=/'));
    leftPage('project', new URL('https://x.test/account'));
    expect(takeOpenGuestItems()).toEqual({ project: 'p1' });
    setOpenGuestItem('project', 'p1');
    leftPage('project', new URL('https://x.test/gallery'));
    expect(takeOpenGuestItems()).toEqual({});
  });

  it('never from My Projects’ hidden frame', () => {
    state.frame = true;
    setOpenGuestItem('project', 'p1');
    expect(takeOpenGuestItems()).toEqual({});
  });
});
