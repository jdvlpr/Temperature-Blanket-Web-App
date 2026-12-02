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

// Yarn Needed for the open project, from the active design's pieces and the
// estimate entered in its settings. The sums are in $lib/utils/yarn-needed.ts;
// what My Stash holds against them is in yarn-needed-stash.svelte.ts (kept apart
// so the PDF, which only says what's needed, doesn't load My Stash).

import { gauges } from '#lib/state/gauges-state.svelte.js';
import { locations } from '#lib/state/location-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { dayOf, shortDay } from '#lib/utils/project-progress.js';
import { hasValues } from '#lib/utils/weather-days.js';
import {
  needKey,
  suggestTestDay,
  yarnNeeded,
  type NeedColor,
  type NeedLine,
  type YarnNeeded,
  type YarnUnit,
} from '#lib/utils/yarn-needed.js';

class YarnNeededState {
  /** Grams per unit as entered for the open design, or undefined */
  perUnit = $derived(previews.active?.settings.yarnPerUnit);

  /** What "Yarn per ..." says: the design's piece, or a week where its days are weeks */
  unit: YarnUnit = $derived.by(() => {
    const unit = previews.active?.yarnUnit ?? 'day';
    return unit === 'day' && weather.grouping === 'week' ? 'week' : unit;
  });

  /** Days (or weeks, grouped) that have weather so far, in order from the first */
  countedDays = $derived.by(() => {
    let last = -1;
    weather.data.forEach((day, index) => {
      if (hasValues(day)) last = index;
    });
    return last + 1;
  });

  /** The project's days run past the weather got so far */
  soFar = $derived(
    this.countedDays < weather.data.length ||
      locations.totalDays > weather.rawData.length,
  );

  /** The gauges' colors: what a piece's color is */
  colors = $derived<NeedColor[]>(
    gauges.allCreated.flatMap((gauge) => gauge.colors as NeedColor[]),
  );

  result = $derived.by((): YarnNeeded | null => {
    const preview = previews.active;
    if (!preview || !this.perUnit) return null;
    return yarnNeeded({
      pieces: preview.yarnPieces,
      gramsPerDay: this.perUnit,
      countedDays: this.countedDays,
      colors: this.colors,
    });
  });

  /** A color's line, by its gauge color */
  lineFor(color: NeedColor): NeedLine | undefined {
    const key = needKey(color);
    return this.result?.lines.find((line) => line.key === key);
  }

  /** The day to make as a test: the one drawn closest to the average size (shown before an estimate is entered too) */
  testDay = $derived(
    suggestTestDay(previews.active?.yarnPieces ?? [], this.countedDays),
  );

  /** The test day as words: "Jun 1", or "the week of Jun 1" */
  testDayLabel = $derived.by(() => {
    const date = weather.data[this.testDay?.dayIndex ?? -1]?.date;
    if (!date) return '';
    const day = shortDay(dayOf(date));
    return weather.grouping === 'week' ? `the week of ${day}` : day;
  });
}

export const yarnNeededState = new YarnNeededState();
