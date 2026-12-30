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

// Auto ranges someone chose to keep after the weather changed (Keep These
// Ranges), so the gauge stops offering to update them. On this device only, per
// gauge of a project, with the weather they were kept for: other weather asks
// again.

import type { WeatherParam } from '#lib/types/gauge-types.js';
import type { WeatherDay } from '#lib/types/weather-types.js';

const KEY = 'kept_ranges';
/** Kept small: the most recent gauges only */
const LIMIT = 300;

/**
 * The values a gauge's ranges are made from, as a short text that changes when
 * any of them does. In metric, so changing units doesn't change it.
 */
export function weatherFingerprint(
  targets: { id: WeatherParam['id'] }[],
  days: WeatherDay[],
): string {
  // FNV-1a, 32 bits
  let hash = 0x811c9dc5;
  for (const day of days)
    for (const { id } of targets) {
      const value = day[id] as { metric?: number | null } | number | null;
      const text = `${(value && typeof value === 'object' ? value.metric : value) ?? '-'},`;
      for (let i = 0; i < text.length; i++)
        hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
    }
  return `${days.length}-${hash.toString(36)}`;
}

class KeptRanges {
  // [project:gauge, fingerprint], the oldest first
  #records = $state.raw<[string, string][]>([]);

  constructor() {
    if (typeof localStorage === 'undefined') return;
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      if (Array.isArray(stored)) this.#records = stored;
    } catch {
      // Private browsing, or not readable: none kept
    }
  }

  isKept(project: string, gauge: string, fingerprint: string): boolean {
    const key = `${project}:${gauge}`;
    return this.#records.some(([k, f]) => k === key && f === fingerprint);
  }

  keep(project: string, gauge: string, fingerprint: string) {
    const key = `${project}:${gauge}`;
    const others = this.#records.filter(([k]) => k !== key);
    this.#records = [...others, [key, fingerprint] as [string, string]].slice(
      -LIMIT,
    );
    try {
      localStorage.setItem(KEY, JSON.stringify(this.#records));
    } catch {
      // Private browsing: kept until the page closes
    }
  }
}

export const keptRanges = new KeptRanges();
