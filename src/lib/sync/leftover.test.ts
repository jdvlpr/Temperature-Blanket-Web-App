import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  projects: [] as {
    id: string;
    sync?: { ownerUserId: string; dirty: boolean; error: string | null };
  }[],
  palettes: [] as {
    purged?: boolean;
    sync?: { ownerUserId: string; dirty: boolean };
  }[],
  stash: [] as { sync: { ownerUserId: string; dirty: boolean } }[],
  leaveAccount: vi.fn(async () => {}),
  leaveEndedSession: vi.fn(async () => {}),
}));

vi.mock('#lib/storage/projects.svelte.js', () => ({
  ProjectStorage: { getIndex: async () => state.projects },
}));
vi.mock('#lib/storage/palettes.svelte.js', () => ({
  PaletteStorage: { getAll: async () => state.palettes },
}));
vi.mock('#lib/storage/stash.svelte.js', () => ({
  GUEST_OWNER: '',
  StashStorage: { getAll: async () => state.stash },
}));
vi.mock('#lib/sync/sync.svelte.js', () => ({
  leaveAccount: state.leaveAccount,
  leaveEndedSession: state.leaveEndedSession,
}));

import { leaveEndedSessions, leftoverAccounts } from './leftover';

const synced = (ownerUserId: string, dirty = false) => ({
  ownerUserId,
  dirty,
  error: null,
});

describe('leftover accounts', () => {
  beforeEach(() => {
    state.projects = [];
    state.palettes = [];
    state.stash = [];
    state.leaveAccount.mockClear();
    state.leaveEndedSession.mockClear();
    vi.stubGlobal('location', { pathname: '/my-projects', search: '' });
  });

  it('none for a guest, or for changes kept to sync at the next sign-in', async () => {
    state.projects = [{ id: 'g' }, { id: 'k', sync: synced('u1', true) }];
    state.palettes = [{}, { sync: synced('u1', true) }];
    state.stash = [{ sync: synced('') }, { sync: synced('u1', true) }];
    expect(await leftoverAccounts()).toEqual(new Set());
    expect(await leaveEndedSessions(null)).toBe(false);
    expect(state.leaveAccount).not.toHaveBeenCalled();
  });

  it('finds an account whose synced items are still here', async () => {
    state.projects = [{ id: 'p', sync: synced('u1') }];
    state.stash = [{ sync: synced('u2') }];
    expect(await leftoverAccounts()).toEqual(new Set(['u1', 'u2']));
  });

  it('not for the project open in the planner', async () => {
    vi.stubGlobal('location', { pathname: '/', search: '?project=p' });
    state.projects = [{ id: 'p', sync: synced('u1') }];
    expect(await leftoverAccounts()).toEqual(new Set());
  });

  it('leaves them, saying so only for the account this browser knew', async () => {
    state.projects = [{ id: 'p', sync: synced('u1') }];
    state.palettes = [{ sync: synced('u2') }];
    expect(await leaveEndedSessions('u1')).toBe(true);
    expect(state.leaveEndedSession).toHaveBeenCalledWith('u1');
    expect(state.leaveAccount).toHaveBeenCalledWith('u2', false);
    expect(state.leaveAccount).toHaveBeenCalledTimes(1);
  });
});
