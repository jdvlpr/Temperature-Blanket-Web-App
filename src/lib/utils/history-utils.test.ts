// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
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

import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockProject,
  mockPreviews,
  mockWeather,
  mockPreferences,
  mockLocations,
  mockToast,
  mockGauges,
} = vi.hoisted(() => ({
  mockProject: {
    history: {
      current: '' as string | null,
      previous: '' as string | null | undefined,
      next: '' as string | null | undefined,
      isFirst: false,
      isLast: false,
      isUpdating: false,
      undo: vi.fn(),
      redo: vi.fn(),
      push: vi.fn(),
    },
    url: { hash: '' },
    status: { saved: false },
  },
  mockPreviews: {
    all: [{ id: 'rows' }, { id: 'clnr' }] as unknown[],
    active: undefined as
      | {
          id: string;
          extraColorDetails?: unknown;
          settings: { yarnTest?: { grams: number; units: number } };
        }
      | undefined,
    load: vi.fn(),
  },
  mockWeather: {
    grouping: 'day' as string,
    monthGroupingStartDay: undefined as number | undefined,
    setGrouping: vi.fn((g: string) => {
      mockWeather.grouping = g;
    }),
    data: [] as unknown[],
    source: { name: '', useSecondary: false },
  },
  mockPreferences: {
    value: { units: 'imperial', seasons: [] as unknown[] },
  },
  mockLocations: { allValid: true },
  mockToast: { trigger: vi.fn() },
  mockGauges: {
    allGaugesAttributes: [] as unknown[],
    gauges: {
      addById: vi.fn(),
      remove: vi.fn(),
      allCreated: [] as unknown[],
      getSnapshot: vi.fn(),
    },
  },
}));

vi.mock('#lib/utils/feedback.svelte.js', () => ({
  showHistoryChange: vi.fn(),
}));
vi.mock('$app/env', () => ({ browser: true, version: 'test' }));
vi.mock('#lib/storage/autosave.svelte.js', () => ({ projectChanged: vi.fn() }));

vi.mock('#lib/state/gauges-state.svelte.js', () => ({
  allGaugesAttributes: mockGauges.allGaugesAttributes,
  gauges: mockGauges.gauges,
}));

vi.mock('#lib/state/location-state.svelte.js', () => ({
  locations: mockLocations,
}));

vi.mock('#lib/state/preview-state.svelte.js', () => ({
  previews: mockPreviews,
}));

vi.mock('#lib/state/project-state.svelte.js', () => ({
  project: mockProject,
}));

vi.mock('#lib/state/page-state.svelte.js', () => ({
  toast: mockToast,
}));

vi.mock('#lib/state/weather-state.svelte.js', () => ({
  weather: mockWeather,
}));

vi.mock('#lib/storage/preferences.svelte.js', () => ({
  preferences: mockPreferences,
}));

// Only `parseGaugeURLHash` is used by history-utils, and the real module
// transitively pulls in the full yarn colorway dataset via ensureYarnData -
// stub it out rather than loading that for a test that keeps gauges empty.
vi.mock('#lib/utils/load-project-utils.svelte.js', () => ({
  parseGaugeURLHash: vi.fn(),
}));

vi.mock('#lib/utils/seasons-utils.svelte.js', () => ({
  seasonsFromUrlHash: vi.fn(),
}));

const {
  changedColorIndex,
  describeGaugeChange,
  loadFromHistory,
  updateHistory,
} = await import('./history-utils.svelte');

describe('loadFromHistory - preview switching', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPreviews.all = [{ id: 'rows' }, { id: 'clnr' }];
    mockWeather.grouping = 'day';
  });

  it('lazy-loads and activates the preview named in the history state being restored', async () => {
    const fakeRowsInstance = { id: 'rows', load: vi.fn() };
    mockPreviews.load.mockResolvedValue(fakeRowsInstance);

    mockProject.history.current = '&clnr=1';
    mockProject.history.previous = '&rows=1';

    await loadFromHistory({ action: 'Undo' });

    expect(mockProject.history.undo).toHaveBeenCalledOnce();
    expect(mockPreviews.load).toHaveBeenCalledExactlyOnceWith('rows');
    expect(fakeRowsInstance.load).toHaveBeenCalledExactlyOnceWith('1');
    expect(mockToast.trigger).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('Undo: Preview'),
      }),
    );
  });

  it('does not reload the preview when the target history state names the same preview value', async () => {
    mockProject.history.current = '&clnr=1';
    mockProject.history.next = '&clnr=1';

    await loadFromHistory({ action: 'Redo' });

    expect(mockProject.history.redo).toHaveBeenCalledOnce();
    expect(mockPreviews.load).not.toHaveBeenCalled();
  });

  it('restores the Yarn Needed estimate (y, tenths of a gram and units), and clears it when the other state has none', async () => {
    mockPreviews.active = {
      id: 'clnr',
      settings: { yarnTest: { grams: 12.3, units: 1 } },
    };
    mockProject.history.current = '&clnr=1&y=123-1';
    mockProject.history.previous = '&clnr=1';
    await loadFromHistory({ action: 'Undo' });
    expect(mockPreviews.active?.settings.yarnTest).toBeUndefined();

    mockProject.history.current = '&clnr=1';
    mockProject.history.next = '&clnr=1&y=45-7';
    await loadFromHistory({ action: 'Redo' });
    expect(mockPreviews.active?.settings.yarnTest).toEqual({
      grams: 4.5,
      units: 7,
    });
  });

  it('restores accent/border color details when only the x param changed', async () => {
    mockPreviews.active = {
      id: 'clnr',
      extraColorDetails: { accent: { hex: '#000000', name: 'Old' } },
      settings: {},
    };
    mockProject.history.current = '&clnr=1&x=a000000';
    mockProject.history.previous = '&clnr=1&x=af0f3f3!be8e3e2';

    await loadFromHistory({ action: 'Undo' });

    expect(mockPreviews.load).not.toHaveBeenCalled();
    expect(mockPreviews.active?.extraColorDetails).toEqual({
      accent: { hex: '#f0f3f3' },
      border: { hex: '#e8e3e2' },
    });
    expect(mockToast.trigger).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('Undo: Preview'),
      }),
    );
    mockPreviews.active = undefined;
  });
});

describe('updateHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mutate in place - the mocked `gauges-state.svelte` module binds this
    // array reference once, so reassigning `mockGauges.allGaugesAttributes`
    // wouldn't be visible to `updateHistory`'s import of it.
    mockGauges.allGaugesAttributes.length = 0;
    mockGauges.allGaugesAttributes.push({ id: 'temp' });
    mockLocations.allValid = true;
    mockWeather.data = [{}];
    mockProject.url.hash = '';
  });

  it('pushes a live value that matches the stale "next" (redo) entry, not just a brand new value', () => {
    // After an Undo, `next` points at the entry that's about to be discarded
    // if the user makes a new edit instead of redoing. If the new edit's
    // hash happens to coincide with that stale entry, it must still be
    // pushed - otherwise the edit is silently dropped and Undo stays stuck.
    mockProject.url.hash = 'l=1&temp=b';
    mockProject.history.current = '&temp=a';
    mockProject.history.previous = null;
    mockProject.history.next = '&temp=b';

    updateHistory();

    expect(mockProject.history.push).toHaveBeenCalledExactlyOnceWith('&temp=b');
  });

  it('does not push a live value that matches current', () => {
    mockProject.url.hash = 'l=1&temp=a';
    mockProject.history.current = '&temp=a';
    mockProject.history.previous = null;
    mockProject.history.next = null;

    updateHistory();

    expect(mockProject.history.push).not.toHaveBeenCalled();
  });
});

describe('changedColorIndex', () => {
  it('points to the one color that changed', () => {
    expect(changedColorIndex(['a', 'b', 'c'], ['a', 'x', 'c'])).toBe(1);
  });
  it('points to an added color, not the ones it shifted along', () => {
    expect(changedColorIndex(['a', 'b', 'c'], ['a', 'x', 'b', 'c'])).toBe(1);
    expect(changedColorIndex(['a', 'b'], ['a', 'b', 'x'])).toBe(2);
  });
  it('points to a moved color, not the ones it shifted along', () => {
    expect(changedColorIndex(['a', 'b', 'c', 'd'], ['a', 'd', 'b', 'c'])).toBe(
      1,
    );
    expect(changedColorIndex(['a', 'b', 'c', 'd'], ['a', 'c', 'd', 'b'])).toBe(
      3,
    );
  });
  it('points to nothing when no single color changed', () => {
    expect(changedColorIndex(['a', 'b'], ['a', 'b'])).toBeNull();
    expect(changedColorIndex(['a', 'b', 'c'], ['a', 'c'])).toBeNull();
    expect(changedColorIndex(['a', 'b', 'c'], ['x', 'y', 'z'])).toBeNull();
  });
});

describe('describeGaugeChange', () => {
  const options = (change: Record<string, unknown> = {}) =>
    ({
      auto: {
        optimization: 'ranges',
        start: { high: 30, low: 0 },
        increment: 10,
        roundIncrement: true,
      },
      manual: { start: 30, increment: 10 },
      direction: 'high-to-low',
      includeFromValue: true,
      includeToValue: false,
      linked: true,
      mode: 'auto',
      isCustomRanges: false,
      ...change,
    }) as never;
  const red = { hex: '#ff0000', name: 'Ruby Red' } as never;
  const green = { hex: '#00ff00', name: 'Moss' } as never;
  const blue = { hex: '#0000ff' } as never;
  const ranges = [
    { from: 30, to: 20 },
    { from: 20, to: 10 },
  ];
  const state = (change: Record<string, unknown> = {}) => ({
    colors: [red, green],
    ranges,
    rangeOptions: options(),
    ...change,
  });

  it('names a changed color', () => {
    expect(describeGaugeChange(state(), state({ colors: [red, blue] }))).toBe(
      'color 2 changed to #0000ff',
    );
  });

  it('names an added and a removed color', () => {
    expect(
      describeGaugeChange(state(), state({ colors: [red, green, blue] })),
    ).toBe('color 3 added (#0000ff)');
    expect(describeGaugeChange(state(), state({ colors: [green] }))).toBe(
      'color 1 removed (Ruby Red)',
    );
  });

  it('says where a color moved', () => {
    expect(
      describeGaugeChange(
        state({ colors: [red, green, blue] }),
        state({ colors: [blue, red, green] }),
      ),
    ).toBe('color moved to 1');
  });

  it('says how ranges are generated, then direction, ends and linking', () => {
    expect(
      describeGaugeChange(
        state(),
        state({ rangeOptions: options({ mode: 'manual' }) }),
      ),
    ).toBe('ranges set to manual steps, every 10 from 30');
    expect(
      describeGaugeChange(
        state(),
        state({ rangeOptions: options({ direction: 'low-to-high' }) }),
      ),
    ).toBe('direction low to high');
    expect(
      describeGaugeChange(
        state(),
        state({ rangeOptions: options({ includeToValue: true }) }),
      ),
    ).toBe('each range includes both From and To');
    expect(
      describeGaugeChange(
        state(),
        state({ rangeOptions: options({ linked: false }) }),
      ),
    ).toBe('linked ranges off');
  });

  it('names one changed range', () => {
    expect(
      describeGaugeChange(
        state(),
        state({ ranges: [{ from: 30, to: 25 }, ranges[1]] }),
      ),
    ).toBe('range 1 is from 30 to 25');
  });

  it('names the range edited by hand, not just that ranges are custom', () => {
    expect(
      describeGaugeChange(
        state(),
        state({
          ranges: [{ from: 30, to: 25 }, ranges[1]],
          rangeOptions: options({ isCustomRanges: true }),
        }),
      ),
    ).toBe('range 1 is from 30 to 25');
  });

  it('says nothing when nothing it knows changed', () => {
    expect(describeGaugeChange(state(), state())).toBe('');
  });
});
