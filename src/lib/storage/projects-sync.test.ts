import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { ProjectStorage, type StoredProject } from './projects.svelte';

// Shared store for mock
const vi_mockStore = {
  data: new Map<string, unknown>(),
};

vi.mock('idb-keyval', () => ({
  get: vi.fn((key: string) =>
    Promise.resolve(vi_mockStore.data.get(key) || null),
  ),
  set: vi.fn((key: string, value: unknown) => {
    vi_mockStore.data.set(key, value);
    return Promise.resolve();
  }),
  del: vi.fn((key: string) => {
    vi_mockStore.data.delete(key);
    return Promise.resolve();
  }),
  update: vi.fn((key: string, updater: (old: unknown) => unknown) => {
    vi_mockStore.data.set(key, updater(vi_mockStore.data.get(key)));
    return Promise.resolve();
  }),
}));

vi.mock('$app/env', () => ({
  browser: true,
  dev: true,
  version: '1.0.0',
}));

const vi_mockProject = vi.hoisted(() => ({
  url: { href: 'http://localhost/?project=123' },
  onLoaded: { href: 'http://localhost/?project=123' },
  createdAt: '',
}));

const vi_mockWeather = vi.hoisted(() => ({
  source: { name: 'Meteostat', useSecondary: false, settings: {} },
  isUserEdited: false,
  rawData: [],
  wasLoadedFromStorage: false,
  setRawData: (() => {}) as (data: unknown[]) => void,
}));

vi.mock('#lib/state/project-state.svelte.js', () => ({
  project: vi_mockProject,
}));

vi.mock('#lib/state/weather-state.svelte.js', () => ({
  weather: vi_mockWeather,
  getMoonPhase: vi.fn(() => 0),
}));

vi.mock('#lib/state/location-state.svelte.js', () => ({
  locations: {
    projectTitle: 'Test Project',
    all: [],
    load: () => {},
  },
}));

vi.mock('#lib/utils/date-utils.js', () => ({
  dateToISO8601String: vi.fn((d) => d.toISOString().split('T')[0]),
  stringToDate: vi.fn((s) => new Date(s)),
  numberOfDays: vi.fn(() => 1),
  formatDateTime: vi.fn(() => '1/1/2026 at 12:00 PM'),
}));

const saved: StoredProject = {
  date: 'today',
  href: 'http://localhost/?project=123',
  isCustomWeatherData: true,
  title: 'Toronto',
  weatherData: [],
  weatherSource: { name: 'Meteostat', useSecondary: false } as never,
};

describe('ProjectStorage with sync', () => {
  let owner: string | null = null;
  const originalOwner = ProjectStorage.syncOwner;

  beforeEach(() => {
    vi_mockStore.data.clear();
    vi.stubGlobal('indexedDB', {});
    vi.stubGlobal('window', {
      location: { href: 'http://localhost/?project=123' },
    });
    owner = null;
    ProjectStorage.syncOwner = () => owner;
    ProjectStorage.onChange = undefined;
  });

  afterEach(() => {
    ProjectStorage.syncOwner = originalOwner;
    ProjectStorage.onChange = undefined;
  });

  it('keeps a guest save free of sync state', async () => {
    const item = await ProjectStorage.save({ id: '1', localProject: saved });
    expect(item?.sync).toBeUndefined();
  });

  it('marks a signed-in save as the account’s and changed, keeping its revision', async () => {
    owner = 'u1';
    const onChange = vi.fn();
    ProjectStorage.onChange = onChange;

    await ProjectStorage.save({ id: '1', localProject: saved });
    await ProjectStorage.updateSyncStates((item) => ({
      ...item.sync!,
      rev: 7,
      dirty: false,
    }));
    const item = await ProjectStorage.save({ id: '1', localProject: saved });

    expect(item?.sync).toMatchObject({
      ownerUserId: 'u1',
      rev: 7,
      dirty: true,
      error: null,
    });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('queues the deletion of a synced project for the server', async () => {
    owner = 'u1';
    await ProjectStorage.save({ id: 'synced', localProject: saved });
    await ProjectStorage.save({ id: 'never-uploaded', localProject: saved });
    await ProjectStorage.updateSyncStates((item) =>
      item.id === 'synced'
        ? { ...item.sync!, rev: 3, dirty: false }
        : 'unchanged',
    );

    await ProjectStorage.removeById('synced');
    await ProjectStorage.removeById('never-uploaded');

    expect(await ProjectStorage.getIndex()).toEqual([]);
    expect(await ProjectStorage.accountSyncState('u1')).toEqual({
      since: 0,
      pendingDeletes: [{ id: 'synced', baseRev: 3 }],
    });
  });

  it("hides another account's projects only while someone is signed in", async () => {
    await ProjectStorage.save({ id: 'guest', localProject: saved });
    owner = 'u1';
    await ProjectStorage.save({ id: 'mine', localProject: saved });
    owner = 'u2';
    await ProjectStorage.save({ id: 'theirs', localProject: saved });

    owner = 'u1';
    const ids = (await ProjectStorage.getProjectsForDisplay()).map((i) => i.id);
    expect(ids).toEqual(['mine', 'guest']);

    // Signed out: a session may have ended, so nothing is hidden
    owner = null;
    expect(
      (await ProjectStorage.getProjectsForDisplay()).map((i) => i.id),
    ).toEqual(['theirs', 'mine', 'guest']);
  });

  describe('names and the Trash', () => {
    /** Saved while signed in as u1, and uploaded as revision 3 */
    async function syncedProject(id: string) {
      owner = 'u1';
      await ProjectStorage.save({ id, localProject: saved });
      await ProjectStorage.updateSyncStates((item) =>
        item.id === id ? { ...item.sync!, rev: 3, dirty: false } : 'unchanged',
      );
    }

    it('renaming an account’s project gives it a change to upload', async () => {
      await syncedProject('1');
      const onChange = vi.fn();
      ProjectStorage.onChange = onChange;

      await ProjectStorage.rename('1', 'Gift Blanket');

      const [item] = await ProjectStorage.getIndex();
      expect(item.meta.name).toBe('Gift Blanket');
      expect(item.sync).toMatchObject({ rev: 3, dirty: true });
      expect((await ProjectStorage.getById('1'))?.name).toBe('Gift Blanket');
      expect(onChange).toHaveBeenCalled();
    });

    it('undo before the deletion reaches the server calls it off', async () => {
      await syncedProject('1');
      await ProjectStorage.moveToTrash('1');
      expect(
        (await ProjectStorage.accountSyncState('u1')).pendingDeletes,
      ).toEqual([{ id: '1', baseRev: 3 }]);

      await ProjectStorage.restoreFromTrash('1');

      expect(
        (await ProjectStorage.accountSyncState('u1')).pendingDeletes,
      ).toEqual([]);
      const [item] = await ProjectStorage.getIndex();
      // Changed, so a deletion that already reached the server is uploaded over
      expect(item.sync).toMatchObject({ ownerUserId: 'u1', dirty: true });
      expect(await ProjectStorage.getTrash()).toEqual([]);
    });

    it('restores a project as changed after its deletion reached the server', async () => {
      await syncedProject('1');
      await ProjectStorage.moveToTrash('1');
      // The sync sent the deletion
      await ProjectStorage.updateAccountSyncState('u1', () => ({
        since: 4,
        pendingDeletes: [],
      }));

      await ProjectStorage.restoreFromTrash('1');

      const [item] = await ProjectStorage.getIndex();
      expect(item.sync).toMatchObject({ rev: 3, dirty: true });
    });

    it("keeps another account's projects out of the Trash while signed in", async () => {
      await syncedProject('mine');
      await ProjectStorage.moveToTrash('mine');
      owner = null;
      await ProjectStorage.save({ id: 'guest', localProject: saved });
      await ProjectStorage.moveToTrash('guest');

      owner = 'u2';
      expect((await ProjectStorage.getTrash()).map((t) => t.item.id)).toEqual([
        'guest',
      ]);
      // Emptying it leaves the other account's alone
      await ProjectStorage.emptyTrash();
      owner = 'u1';
      expect((await ProjectStorage.getTrash()).map((t) => t.item.id)).toEqual([
        'mine',
      ]);
    });

    it("restores another account's project to this browser only", async () => {
      await syncedProject('1');
      await ProjectStorage.moveToTrash('1');
      owner = null;

      await ProjectStorage.restoreFromTrash('1');

      expect((await ProjectStorage.getIndex())[0].sync).toBeUndefined();
    });

    it("signing out removes the account's projects from the Trash; deleting the account keeps them", async () => {
      await syncedProject('1');
      await syncedProject('2');
      await ProjectStorage.moveToTrash('1');
      await ProjectStorage.leaveAccountTrash('u1', false);
      expect(await ProjectStorage.getTrash()).toEqual([]);

      await ProjectStorage.moveToTrash('2');
      await ProjectStorage.leaveAccountTrash('u1', true);
      owner = null;
      const [kept] = await ProjectStorage.getTrash();
      expect(kept.item.id).toBe('2');
      expect(kept.item.sync).toBeUndefined();
    });
  });
});
