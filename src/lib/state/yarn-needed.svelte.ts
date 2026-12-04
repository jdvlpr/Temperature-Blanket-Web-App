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
import { progress } from '#lib/state/progress-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { preferences } from '#lib/storage/preferences.svelte.js';
import { gramsTo } from '#lib/stash/amounts.js';
import type { Unit } from '#lib/types/weather-types.js';
import { dayOf } from '#lib/utils/project-progress.js';
import { pluralize } from '#lib/utils/string-utils.js';
import { hasValues } from '#lib/utils/weather-days.js';
import {
  needKey,
  suggestSwatchUnits,
  swatchSize,
  yarnNeeded,
  type NeedColor,
  type NeedLine,
  type YarnMeasure,
  type YarnNeeded,
  type YarnUnit,
} from '#lib/utils/yarn-needed.js';
import { swatchDates, swatchDetail } from '#lib/utils/yarn-swatch.js';

/** Designs whose pieces are stitches, so a swatch can be given as a stitch count */
const STITCH_DESIGNS = ['rows', 'cosq', 'rsun'];

class YarnNeededState {
  /** The weight its figures are in (and its test swatch starts in): the person's choice, g until changed; not the weather's units */
  weightUnit: 'g' | 'oz' = $derived(preferences.value.yarnWeightUnit ?? 'g');

  /** The same, as the units the yarn-needed sums take (they only use the weight) */
  needUnits: Unit = $derived(this.weightUnit === 'oz' ? 'imperial' : 'metric');

  /** A test swatch's weight in that unit, as its dialog shows it: "12.3 g", "0.43 oz" */
  swatchWeight(grams: number): string {
    const unit = this.weightUnit;
    return `${Number(gramsTo(grams, unit).toFixed(unit === 'oz' ? 2 : 1))} ${unit}`;
  }

  /** Remembers the weight to show, here and on the account */
  setWeightUnit(unit: 'g' | 'oz') {
    preferences.value.yarnWeightUnit = unit;
  }

  /** The weighed test swatch as entered for the open design, or undefined */
  measure: YarnMeasure | undefined = $derived(
    previews.active?.settings.yarnTest,
  );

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
    if (!preview || !this.measure) return null;
    return yarnNeeded({
      pieces: preview.yarnPieces,
      measure: this.measure,
      countedDays: this.countedDays,
      colors: this.colors,
    });
  });

  /** A color's line, by its gauge color */
  lineFor(color: NeedColor): NeedLine | undefined {
    const key = needKey(color);
    return this.result?.lines.find((line) => line.key === key);
  }

  /** How many units the test swatch is to be (shown before one is entered too) */
  swatchUnits = $derived(
    suggestSwatchUnits(previews.active?.yarnPieces ?? [], this.countedDays),
  );

  /**
   * The units from the start that are made, through Progress's day (none when
   * it isn't set), as far as the weather goes: what could be weighed instead
   */
  madeUnits = $derived.by(() => {
    if (!progress.madeThrough) return 0;
    let made = 0;
    while (made < this.countedDays && progress.isMadeAt(made)) made++;
    return made;
  });

  /** A swatch's first and last day, as `swatchDates` words them (year when asked, else when not this one's) */
  datesFor(units: number, year?: boolean): string {
    const first = weather.data[0]?.date;
    if (!first || units < 1) return '';
    const start = dayOf(first);
    const last =
      progress.lastDayAt(Math.min(units, weather.data.length) - 1) ?? start;
    return swatchDates(
      start,
      last,
      year ??
        (last.slice(0, 4) !== String(new Date().getFullYear()) ||
          start.slice(0, 4) !== String(new Date().getFullYear())),
    );
  }

  /** What's in a swatch of `units` units: its stitches or units, in words */
  detailFor(units: number): string {
    const preview = previews.active;
    return swatchDetail({
      units,
      size: swatchSize(preview?.yarnPieces ?? [], units),
      noun: this.unit,
      stitches: !!preview && STITCH_DESIGNS.includes(preview.id),
      fixedRow: preview?.id === 'rows' && this.unit === 'row',
    });
  }

  /** The saved swatch's days in words: "Jan 1", or "the first 3 days (Jan 1–3)"; empty with none */
  savedFor = $derived.by(() => {
    const units = this.measure?.units;
    if (!units) return '';
    const dates = this.datesFor(units);
    return units === 1
      ? dates
      : `the first ${units} ${pluralize(weather.grouping, units)} (${dates})`;
  });
}

export const yarnNeededState = new YarnNeededState();
