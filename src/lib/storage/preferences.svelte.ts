import type { PaletteImageSettings } from '#lib/features/palette-image/layout.js';
import type { SavedPdfSettings } from '#lib/features/pdf/options.js';
import type { PageLayout } from '#lib/types/page-types.js';
import type { SkeinSizes } from '#lib/stash/skein-sizes.js';
import type { Unit } from '#lib/types/weather-types.js';
import { DEFAULT_SEASONS } from '#lib/constants/seasons-constants.js';

// Season configuration type
type SeasonConfig = {
  id: string;
  label: string;
  startDate: string; // MM-DD format
  endDate: string; // MM-DD format
};

/** Motion feedback settings */
export type EffectsPreferences = {
  /** `'system'` follows the device's Reduce Motion setting; `'reduce'` always reduces motion */
  motion: 'system' | 'reduce';
};

export const DEFAULT_EFFECTS: EffectsPreferences = {
  motion: 'system',
};

// User preferences for the web app stored in local storage
type LocalStatePreferencesType = {
  disableToastAnalytics: boolean;
  layout: PageLayout;
  seasons: SeasonConfig[];
  theme: {
    id: string; // `"classic"` or one of the presets in plugins.themes.presets in [tailwind.config.js])
    mode: 'light' | 'dark' | 'system';
    roundness?: 'sharp' | 'rounded' | 'pill'; // Controls --radius-base and --radius-container
    spacing?: 'compact' | 'normal' | 'relaxed'; // Controls --spacing
    textScale?: 'small' | 'normal' | 'large'; // Controls --text-scaling
    headingStyle?: 'classic' | 'playful' | 'refined'; // Controls heading font-variation-settings
  };
  units: Unit | null;
  /** The palette image export's last settings; missing until first changed */
  /** The export's last choices; its layout and space between always start as the View menu's */
  paletteImage?: Omit<PaletteImageSettings, 'layout' | 'gaps'>;
  /** Motion settings; missing until first changed */
  effects?: EffectsPreferences;
  /** The yarn chosen first where none is, as `{brandId}-{yarnId}`; missing or `''` for none */
  defaultYarn?: string;
  /** View › Fill with color: colorway cards and rows, and palette colors, take their yarn's color; missing until first changed (off) */
  fillColor?: boolean;
  /** View › Space between items, for each layout: cards or rows apart (`true`) or meeting in one block; missing until first changed (apart in a grid, meeting in a list) */
  itemSpacing?: Partial<Record<PageLayout, boolean>>;
  /** The PDF's last choices; its layout, fill and days start as the View menu's; missing until first downloaded */
  pdf?: SavedPdfSettings;
  /** My Projects' View menu: projects and palettes as cards in a grid, or one per row; missing until first changed (grid) */
  myProjectsLayout?: PageLayout;
  /** The person's skein size for each yarn, by `${brandId}/${yarnId}`; only yarns that differ from the catalog's default, missing until first set. Synced; the exact shape is in $lib/stash/skein-sizes */
  skeinSizes?: SkeinSizes;
  /** Yarn Units › Weight: the weight yarn is shown in (My Stash, Yarn Needed's dialog, gauge tiles, PDF, Google Sheet) and a test swatch starts in; also Yarn Needed's "Show in". Missing until first changed (g). Synced; apart from `units`, which is the weather's (read both through $lib/state/yarn-units) */
  yarnWeightUnit?: 'g' | 'oz';
  /** Yarn Units › Length: the length yarn is shown in (skein sizes); missing or `''` until first chosen, following `units` till then (yd with imperial). Synced */
  yarnLengthUnit?: '' | 'm' | 'yd';
  /** `'closed'` once the invite to try the iPhone app's test version (TestFlight) is closed or followed; missing until then. Synced */
  testFlightInvite?: '' | 'closed';
  /** View › Yarn Details in the palette card's ranges (a project's gauge): the Yarn Needed tile before each color's days (a button opening Yarn Needed on that colorway); `false` hides it, missing until first changed (on) */
  yarnDetails?: boolean;
  /** Show Colors in every weather table (the Weather step's, Edit Weather Data, View All Changes, a range's days, the Daytime Rows stitches): a swatch and "Color 3" beside each value; missing until first changed (off) */
  weatherShowColors?: boolean;
};

/**
 * Whether this browser had preferences before this page load (they're written
 * on every visit, since 5.0.0): someone who's been here before. Read before
 * `preferences` below can write its defaults.
 */
export const hadPreferences = (() => {
  try {
    return (
      typeof localStorage !== 'undefined' &&
      localStorage.getItem('preferences') !== null
    );
  } catch {
    return false;
  }
})();

export const preferences = persistedState<LocalStatePreferencesType>(
  'preferences',
  {
    disableToastAnalytics: false,
    layout: 'list',
    seasons: DEFAULT_SEASONS,
    theme: {
      id: 'classic',
      mode: 'system',
      roundness: 'pill',
      spacing: 'normal',
      textScale: 'normal',
      headingStyle: 'classic',
    },
    units: null,
  },
);

// The following persisted state functionality was copied from: https://github.com/oMaN-Rod/svelte-persisted-state/blob/main/src/lib/index.svelte.ts
type Serializer<T> = {
  parse: (text: string) => T;
  stringify: (object: T) => string;
};

type StorageType = 'local' | 'session';

interface Options<T> {
  storage?: StorageType;
  serializer?: Serializer<T>;
  syncTabs?: boolean;
  onWriteError?: (error: unknown) => void;
  onParseError?: (error: unknown) => void;
  beforeRead?: (value: T) => T;
  beforeWrite?: (value: T) => T;
}

function getStorage(type: StorageType) {
  return type === 'local' ? localStorage : sessionStorage;
}

export function persistedState<T>(
  key: string,
  initialValue: T,
  options: Options<T> = {},
) {
  const {
    storage = 'local',
    serializer = JSON,
    syncTabs = true,
    onWriteError = console.error,
    onParseError = console.error,
    beforeRead = (v: T) => v,
    beforeWrite = (v: T) => v,
  } = options;

  const browser =
    typeof window !== 'undefined' && typeof document !== 'undefined';
  const storageArea = browser ? getStorage(storage) : null;

  let storedValue: T;
  // What's in storage as far as this tab knows: last read there, written
  // there, or sent by another tab. Never written back, or two tabs could
  // echo each other's changes forever (each passing on the other's older one)
  let synced: string | null = null;

  try {
    const item = storageArea?.getItem(key);
    synced = item ?? null;
    storedValue = item ? beforeRead(serializer.parse(item)) : initialValue;
  } catch (error) {
    onParseError(error);
    storedValue = initialValue;
  }

  let state = $state(storedValue);

  // While held, changes stay in this tab: nothing is written, so other tabs
  // don't take them. What another tab writes meanwhile waits for release.
  let held = false;
  let heldIncoming: string | null | undefined;

  function updateStorage(value: T) {
    if (held) return;
    try {
      const serialized = serializer.stringify(beforeWrite(value));
      if (serialized === synced) return;
      storageArea?.setItem(key, serialized);
      synced = serialized;
    } catch (error) {
      onWriteError(error);
    }
  }

  // Another tab changed it, or cleared storage: take that, without writing
  // it back
  function onStorage(event: StorageEvent) {
    if (event.storageArea !== localStorage) return;
    try {
      if (held && (event.key === key || event.key === null)) {
        heldIncoming = event.key === key ? event.newValue : null;
        synced = heldIncoming;
        return;
      }
      if (event.key === key) {
        synced = event.newValue;
        state = beforeRead(
          event.newValue ? serializer.parse(event.newValue) : initialValue,
        );
      } else if (event.key === null) {
        state = initialValue;
        synced = serializer.stringify(beforeWrite(initialValue));
      }
    } catch (error) {
      onParseError(error);
    }
  }

  const listening =
    syncTabs && typeof window !== 'undefined' && storage === 'local';
  if (listening) window.addEventListener('storage', onStorage);

  const stopSaving = $effect.root(() => {
    $effect(() => {
      updateStorage(state);
    });
  });

  // Replaced when this file changes in development: the old copy stops, or
  // it would keep listening and writing alongside the new one
  import.meta.hot?.dispose(() => {
    if (listening) window.removeEventListener('storage', onStorage);
    stopSaving();
  });

  return {
    get value() {
      return state;
    },
    set value(newValue: T) {
      state = newValue;
    },
    reset() {
      state = initialValue;
    },
    /**
     * Keeps changes in this tab until `release()`, for a value that's only
     * changed for a while (and put back before releasing).
     */
    hold() {
      held = true;
    },
    /** Saves again: takes what another tab wrote meanwhile, or saves this tab's */
    release() {
      if (!held) return;
      held = false;
      if (heldIncoming !== undefined) {
        const incoming = heldIncoming;
        heldIncoming = undefined;
        try {
          state = beforeRead(
            incoming ? serializer.parse(incoming) : initialValue,
          );
        } catch (error) {
          onParseError(error);
        }
      } else updateStorage(state);
    },
  };
}
