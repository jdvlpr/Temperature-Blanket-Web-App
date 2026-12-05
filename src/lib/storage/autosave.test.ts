import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  project: {
    url: { href: 'https://x.test/?project=p1#a' },
    status: { saved: false },
  },
  sync: { active: true },
  owner: 'u1' as string | null,
  index: [] as {
    id: string;
    sync?: { ownerUserId: string; updatedAt?: number };
    updatedAt?: number;
  }[],
  trash: [] as { id: string; sync?: { ownerUserId: string } }[],
  save: vi.fn(async (): Promise<unknown> => null),
  thumbnailFrame: false,
  guestItem: vi.fn(),
}));

vi.mock('./thumbnails.js', () => ({
  isThumbnailFrame: () => state.thumbnailFrame,
  frameDone: vi.fn(),
  keepThumbnail: vi.fn(async () => false),
}));
vi.mock('#lib/sync/join-on-sign-in.js', () => ({
  setOpenGuestItem: state.guestItem,
}));

vi.mock('$app/navigation', () => ({ goto: vi.fn(async () => {}) }));
vi.mock('#lib/state/project-state.svelte.js', () => ({
  project: state.project,
}));
vi.mock('#lib/sync/status.svelte.js', () => ({ sync: state.sync }));
vi.mock('#lib/accounts/summary.svelte.js', () => ({
  account: { summary: { id: 'u1' } },
}));
vi.mock('#lib/storage/projects.svelte.js', () => ({
  lastSavedAt: (i: (typeof state.index)[number]) =>
    i.sync?.updatedAt ?? i.updatedAt ?? null,
  ProjectStorage: {
    syncOwner: () => state.owner,
    getIndex: async () => state.index,
    save: state.save,
    moveToTrash: async (id: string) => {
      state.trash = state.index.filter((i) => i.id === id);
      state.index = state.index.filter((i) => i.id !== id);
    },
    restoreFromTrash: async (id: string) => {
      state.index.push(...state.trash.filter((i) => i.id === id));
      state.trash = [];
    },
  },
}));

import {
  autosave,
  IDLE_MS,
  MAX_WAIT_MS,
  projectChanged,
  projectSaved,
  resetAutosave,
  SETTLE_MS,
  trashOpenProject,
  unsavedWork,
  weatherArrived,
} from './autosave.svelte';

const edit = (hash: string) => {
  state.project.url.href = `https://x.test/?project=p1#${hash}`;
  projectChanged();
};

/** Opens p1 as the account's saved project */
async function open() {
  edit('a');
  await vi.waitFor(() => expect(autosave.on).toBe(true));
}

describe('autosave', () => {
  beforeEach(() => {
    resetAutosave();
    state.owner = 'u1';
    state.sync.active = true;
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u1' } }];
    state.project.status.saved = false;
    state.save.mockReset();
    state.save.mockImplementation(async () => null);
    state.thumbnailFrame = false;
    state.guestItem.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('opening a saved project is not a change, and counts as saved', async () => {
    await open();
    expect(state.save).not.toHaveBeenCalled();
    expect(state.project.status.saved).toBe(true);
  });

  it('saves once, a moment after editing stops', async () => {
    await open();
    vi.useFakeTimers();
    edit('b');
    expect(autosave.state).toBe('waiting');
    await vi.advanceTimersByTimeAsync(IDLE_MS - 100);
    edit('c');
    await vi.advanceTimersByTimeAsync(IDLE_MS - 100);
    expect(state.save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(state.save).toHaveBeenCalledTimes(1);
    expect(autosave.state).toBe('saved');
    expect(state.project.status.saved).toBe(true);
  });

  it('while edits keep coming, still saves every so often', async () => {
    await open();
    vi.useFakeTimers();
    for (let t = 0; t <= MAX_WAIT_MS; t += IDLE_MS / 2) {
      edit(`e${t}`);
      await vi.advanceTimersByTimeAsync(IDLE_MS / 2);
    }
    expect(state.save).toHaveBeenCalledTimes(1);
  });

  it('undoing back to the saved project saves nothing', async () => {
    await open();
    vi.useFakeTimers();
    edit('b');
    edit('a');
    await vi.advanceTimersByTimeAsync(IDLE_MS * 2);
    expect(state.save).not.toHaveBeenCalled();
    expect(autosave.state).toBe('saved');
  });

  it('weather edits save even though the link is unchanged', async () => {
    await open();
    vi.useFakeTimers();
    projectChanged({ weather: true });
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledTimes(1);
  });

  describe('a new project', () => {
    /** Save (the first) stores it, signed in, in the account */
    const firstSaveStores = (sync = true) =>
      state.save.mockImplementationOnce(async () => {
        const item = sync
          ? { id: 'p1', sync: { ownerUserId: 'u1' } }
          : { id: 'p1' };
        state.index = [item];
        return { ...item, meta: { href: state.project.url.href } };
      });

    beforeEach(() => {
      state.index = [];
      vi.useFakeTimers();
    });

    it('isn’t saved for getting weather, nor what changes by itself after', async () => {
      edit('a');
      // The default gauge, seasons, Auto ranges
      await vi.advanceTimersByTimeAsync(SETTLE_MS / 2);
      edit('b');
      await vi.advanceTimersByTimeAsync(SETTLE_MS / 2);
      edit('c');
      await vi.advanceTimersByTimeAsync(SETTLE_MS * 3);
      expect(state.save).not.toHaveBeenCalled();
      expect(autosave.on).toBe(false);
      expect(unsavedWork()).toBe(false);
    });

    it('a change that never reports itself while settling is still how it starts', async () => {
      edit('a');
      state.project.url.href = 'https://x.test/?project=p1#b';
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      projectChanged();
      await vi.advanceTimersByTimeAsync(IDLE_MS);
      expect(state.save).not.toHaveBeenCalled();
    });

    it('saves at its first change, as Save does, then saves by itself', async () => {
      edit('a');
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      firstSaveStores();
      edit('b');
      expect(unsavedWork()).toBe(true);
      await vi.waitFor(() => expect(autosave.on).toBe(true));
      // Save's own: to the account when signed in
      expect(state.save).toHaveBeenCalledWith();
      expect(autosave.account).toBe(true);
      expect(state.project.status.saved).toBe(true);
      edit('c');
      await vi.advanceTimersByTimeAsync(IDLE_MS);
      expect(state.save).toHaveBeenCalledTimes(2);
      expect(state.save).toHaveBeenLastCalledWith({
        toAccount: false,
        waitToSync: true,
      });
    });

    it('a key press or tap ends the settling: the next change saves', async () => {
      const listeners = new Map<string, () => void>();
      vi.stubGlobal('document', {
        addEventListener: (type: string, listener: () => void) =>
          listeners.set(type, listener),
        removeEventListener: (type: string) => listeners.delete(type),
      });
      try {
        edit('a');
        expect([...listeners.keys()].sort()).toEqual([
          'keydown',
          'pointerdown',
        ]);
        listeners.get('pointerdown')?.();
        expect(listeners.size).toBe(0);
        firstSaveStores();
        edit('b');
        await vi.waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('a weather edit is a change too', async () => {
      edit('a');
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      firstSaveStores();
      projectChanged({ weather: true });
      await vi.waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
    });

    it('a quick first change, reported with the automatic ones, still saves', async () => {
      const listeners = new Map<string, () => void>();
      vi.stubGlobal('document', {
        addEventListener: (type: string, listener: () => void) =>
          listeners.set(type, listener),
        removeEventListener: (type: string) => listeners.delete(type),
      });
      try {
        // Weather is in, before history has reported anything
        state.project.url.href = 'https://x.test/?project=p1#a';
        weatherArrived();
        // The automatic changes, then a tap and a change, reported as one
        state.project.url.href = 'https://x.test/?project=p1#b';
        listeners.get('pointerdown')?.();
        firstSaveStores();
        edit('c');
        await vi.waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('getting weather again settles again', async () => {
      edit('a');
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      weatherArrived();
      edit('b');
      await vi.advanceTimersByTimeAsync(SETTLE_MS * 2);
      expect(state.save).not.toHaveBeenCalled();
    });

    it('signed out, it saves in this browser and is kept to join the account', async () => {
      state.owner = null;
      edit('a');
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      firstSaveStores(false);
      edit('b');
      await vi.waitFor(() => expect(autosave.on).toBe(true));
      expect(autosave.account).toBe(false);
      expect(state.guestItem).toHaveBeenLastCalledWith('project', 'p1');
    });

    it('never in My Projects’ hidden frame', async () => {
      state.thumbnailFrame = true;
      edit('a');
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      edit('b');
      await vi.advanceTimersByTimeAsync(IDLE_MS);
      expect(state.save).not.toHaveBeenCalled();
    });

    it('undoing back to how it started saves nothing', async () => {
      edit('a');
      await vi.advanceTimersByTimeAsync(SETTLE_MS);
      edit('a');
      await vi.advanceTimersByTimeAsync(IDLE_MS);
      expect(state.save).not.toHaveBeenCalled();
    });
  });

  it('saves projects only in this browser there, never to the account', async () => {
    state.index = [{ id: 'p1' }];
    await open();
    expect(autosave.account).toBe(false);
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledTimes(1);
    expect(state.save).toHaveBeenCalledWith({
      toAccount: false,
      waitToSync: true,
    });
    expect(autosave.state).toBe('saved');
  });

  it('a project in the account saves to it', async () => {
    await open();
    expect(autosave.account).toBe(true);
  });

  it('another account’s project waits for Save', async () => {
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u2' } }];
    edit('a');
    await Promise.resolve();
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS * 2);
    expect(autosave.on).toBe(false);
    expect(state.save).not.toHaveBeenCalled();
  });

  it('after the first Save, later changes save by themselves', async () => {
    state.index = [];
    edit('a');
    await Promise.resolve();
    // Save stores it in the account
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u1' } }];
    projectSaved();
    await vi.waitFor(() => expect(autosave.on).toBe(true));
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledTimes(1);
  });

  it('not signed in: projects in this browser still save there', async () => {
    state.owner = null;
    state.index = [{ id: 'p1' }];
    await open();
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledTimes(1);
  });

  it('not signed in: an account’s project kept here saves here, still the account’s', async () => {
    state.owner = null;
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u1' } }];
    await open();
    expect(autosave.account).toBe(false);
    // It syncs at the account's next sign-in; it never joins another
    expect(state.guestItem).toHaveBeenLastCalledWith('project', null);
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledWith({
      toAccount: false,
      waitToSync: true,
    });
  });

  it('stops rather than overwrite what another tab saved', async () => {
    state.index = [{ id: 'p1', updatedAt: 1 }];
    await open();
    // The other tab saves
    state.index = [{ id: 'p1', updatedAt: 2 }];
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS * 2);
    expect(state.save).not.toHaveBeenCalled();
    expect(autosave.state).toBe('conflict');
  });

  it('adding it to the account is not mistaken for another device', async () => {
    state.index = [{ id: 'p1', updatedAt: 1 }];
    await open();
    state.index = [
      { id: 'p1', updatedAt: 1, sync: { ownerUserId: 'u1', updatedAt: 9 } },
    ];
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledTimes(1);
    expect(autosave.state).toBe('saved');
  });

  it('stops rather than overwrite a newer version from another device', async () => {
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u1', updatedAt: 1 } }];
    await open();
    // A sync brings in the other device's edit
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u1', updatedAt: 2 } }];
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS * 2);
    expect(state.save).not.toHaveBeenCalled();
    expect(autosave.state).toBe('conflict');
    expect(state.project.status.saved).toBe(false);
  });

  it('its own saves are not mistaken for another device', async () => {
    state.index = [{ id: 'p1', sync: { ownerUserId: 'u1', updatedAt: 1 } }];
    state.save.mockImplementation(async () => {
      state.index = [{ id: 'p1', sync: { ownerUserId: 'u1', updatedAt: 5 } }];
      return null;
    });
    await open();
    vi.useFakeTimers();
    edit('b');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    edit('c');
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    expect(state.save).toHaveBeenCalledTimes(2);
    expect(autosave.state).toBe('saved');
    state.save.mockImplementation(async () => null);
  });

  it('opening another project starts over rather than saving it', async () => {
    await open();
    vi.useFakeTimers();
    state.index.push({ id: 'p2', sync: { ownerUserId: 'u1' } });
    state.project.url.href = 'https://x.test/?project=p2#z';
    projectChanged();
    await vi.advanceTimersByTimeAsync(IDLE_MS * 2);
    expect(state.save).not.toHaveBeenCalled();
  });

  it('moved to the Trash, it stops saving, with nothing to lose by leaving', async () => {
    await open();
    vi.useFakeTimers();
    edit('b');
    await trashOpenProject();
    // The waiting change went in first, so Undo brings it back too
    expect(state.save).toHaveBeenCalledTimes(1);
    expect(state.trash.map((i) => i.id)).toEqual(['p1']);
    expect(autosave.on).toBe(false);
    expect(state.project.status.saved).toBe(true);
    edit('c');
    await vi.advanceTimersByTimeAsync(IDLE_MS * 2);
    expect(state.save).toHaveBeenCalledTimes(1);
  });
});
