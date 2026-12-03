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

// A "New" mark where a feature lives, until it's first used, for everyone.
// Each feature's mark is only for the release it came in: from the next
// feature release on, it's gone whether used or not. Seen features are kept
// in this browser.

import { version } from '$app/env';
import { featureRelease } from './whats-new.svelte';

const KEY = 'new_features_seen';

/** Each feature with a mark, and the release it came in */
const FEATURES = {
  stash: '7.3',
  'yarn-needed': '7.3',
} as const;

export type NewFeature = keyof typeof FEATURES;

function readSeen(): NewFeature[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

class NewFeatures {
  /** Features already used; on the server, all of them (nothing to show) */
  #seen = $state<NewFeature[] | null>(null);

  constructor() {
    if (typeof localStorage === 'undefined') return;
    this.#seen = readSeen();
  }

  /** Whether the feature's mark shows */
  is(feature: NewFeature) {
    return (
      this.#seen !== null &&
      !this.#seen.includes(feature) &&
      featureRelease(FEATURES[feature]) === featureRelease(version)
    );
  }

  /** The feature was used: its mark goes */
  markSeen(feature: NewFeature) {
    if (!this.#seen || this.#seen.includes(feature)) return;
    this.#seen = [...this.#seen, feature];
    try {
      localStorage.setItem(KEY, JSON.stringify(this.#seen));
    } catch {
      // Private browsing: it shows again next time
    }
  }
}

export const newFeatures = new NewFeatures();
