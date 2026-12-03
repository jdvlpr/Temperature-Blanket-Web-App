import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env', () => ({ browser: true }));

const store = new Map<string, string>();
const listeners: ((event: StorageEvent) => void)[] = [];
vi.stubGlobal('localStorage', {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
});
vi.stubGlobal('window', {
  addEventListener: (type: string, listener: (event: StorageEvent) => void) =>
    type === 'storage' && listeners.push(listener),
});

const KEY = 'tb_library_first_load';
// A reload partway through the downloads
store.set(KEY, JSON.stringify({ userId: 'a', phase: 'downloading' }));

const {
  beginFirstLoad,
  endFirstLoad,
  firstLoad,
  firstLoadFor,
  firstLoadPictures,
  firstLoadProgress,
} = await import('./first-load.svelte');

describe('first load', () => {
  it('keeps waiting after a reload, for that account only', () => {
    expect(firstLoadFor('a')).toBe('downloading');
    expect(firstLoadFor('b')).toBeNull();
    expect(firstLoadFor(undefined)).toBeNull();
  });

  it('goes on to pictures, then ends', () => {
    firstLoadPictures('a');
    expect(firstLoadFor('a')).toBe('pictures');
    expect(JSON.parse(store.get(KEY)!).phase).toBe('pictures');

    firstLoadProgress(3, 10);
    expect([firstLoad.done, firstLoad.total]).toEqual([3, 10]);

    // Another account's end leaves it alone
    endFirstLoad('b');
    expect(firstLoadFor('a')).toBe('pictures');

    endFirstLoad('a');
    expect(firstLoadFor('a')).toBeNull();
    expect(store.has(KEY)).toBe(false);
  });

  it('starts counting afresh, and ends on sign-out', () => {
    beginFirstLoad('b');
    expect(firstLoadFor('b')).toBe('downloading');
    expect(firstLoad.total).toBe(0);
    // Pictures belong to the account that's loading
    firstLoadPictures('a');
    expect(firstLoadFor('b')).toBe('downloading');
    endFirstLoad();
    expect(firstLoadFor('b')).toBeNull();
  });

  it('follows another tab', () => {
    store.set(KEY, JSON.stringify({ userId: 'c', phase: 'pictures' }));
    listeners.forEach((listener) => listener({ key: KEY } as StorageEvent));
    expect(firstLoadFor('c')).toBe('pictures');
    store.delete(KEY);
    listeners.forEach((listener) => listener({ key: KEY } as StorageEvent));
    expect(firstLoadFor('c')).toBeNull();
  });
});
