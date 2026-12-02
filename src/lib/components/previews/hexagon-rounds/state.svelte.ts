// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)

// This file is part of Temperature-Blanket-Web-App.

// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.

// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.

// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

import { CHARACTERS_FOR_URL_HASH } from '#lib/constants/page-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { hexagonRoundPieces } from '#lib/utils/yarn-pieces.js';
import type { YarnUnit } from '#lib/utils/yarn-needed.js';
import type { WeatherParam } from '#lib/types/gauge-types.js';
import type { BasePreviewSettings } from '#lib/types/preview-types.js';
import type { Color } from '#lib/types/yarn-types.js';
import { setTargets } from '#lib/utils/preview-utils.svelte.js';
import { chunkArray } from '#lib/utils/weather-utils.svelte.js';
import {
  resolveExtraColors,
  type ExtraColorDetails,
  type PreviewExtraColor,
} from '#lib/utils/extra-colors-utils.js';
import chroma from 'chroma-js';
import { untrack } from 'svelte';
import Preview from './Preview.svelte';
import Settings from './Settings.svelte';

interface HexagonRoundsPreviewSettings extends BasePreviewSettings {
  selectedTarget: WeatherParam['id'];
  roundsPerHexagon: number;
  columns: number;
  additionalRoundsColor: NonNullable<Color['hex']>;
  hexagonBorder: number;
  layoutBorder: number;
}

export interface HexagonRoundsSection {
  x: number;
  y: number;
  size: number;
  color: Color['hex'];
  isWeather: boolean;
  dayIndex: number;
}

export class HexagonRoundsPreviewClass {
  constructor() {
    // Seed the default layout border immediately from the current weather
    // data length. This preview is now constructed lazily right as it
    // becomes active, so the "not active" effect below would otherwise
    // never get a chance to run before `previews.activeId` is set.
    if (weather.data.length === 365) this.settings.layoutBorder = 1;
    else if (weather.data.length === 366) this.settings.layoutBorder = 2;

    $effect.root(() => {
      // If a gauge is created or deleted, handle updating the available weather parameter targets
      $effect(() => {
        if (gauges.allCreated.length) {
          this.settings.selectedTarget = setTargets(
            this.settings.selectedTarget,
          );
        }
      });

      $effect(() => {
        void weather.data.length;
        // When weather data is loaded or changed, set the default layout border based on 365 or 366 days of weather data, if not the active preview
        untrack(() => {
          if (previews.activeId === this.id) return;
          if (weather.data.length === 365) this.settings.layoutBorder = 1;
          else if (weather.data.length === 366) this.settings.layoutBorder = 2;
        });
      });
    });
  }

  // *******************
  // Constant properties
  // *******************
  name = 'Hexagon Rounds';

  id = 'hxrd';

  svg = $state<SVGSVGElement | null>(null);

  img = {
    light: './images/preview_icons/Hexagon Rounds.png',
    dark: './images/preview_icons/Hexagon Rounds White.png',
  };

  wpTagId = 15;

  wpTagSlug = 'hexagon-rounds';

  settingsComponent = Settings;

  previewComponent = Preview;

  sections = $state<HexagonRoundsSection[]>([]);

  /**
   * What the preview draws in each color, for Yarn Needed. The last `layoutBorder`
   * days are only drawn as the layout's border rings, not in `sections`, so as
   * border they're left out ("Border and joining yarn aren't included").
   */
  get yarnPieces() {
    return hexagonRoundPieces(this.sections);
  }

  /** What "Yarn per ..." calls one of the days' pieces */
  get yarnUnit(): YarnUnit {
    return 'round';
  }

  borderHexagons = $state<HexagonRoundsSection[]>([]);

  STITCH_SIZE = 10;

  // *******************
  // User settings properties
  // *******************
  settings = $state<HexagonRoundsPreviewSettings>({
    selectedTarget: 'tmax',
    roundsPerHexagon: 7,
    columns: 6,
    additionalRoundsColor: '#f0f3f3',
    hexagonBorder: 0,
    layoutBorder: 2,
    useSeasonTargets: false,
  });

  // *******************
  // Derived properties
  // *******************

  weatherDataInUse = $derived.by(() => {
    if (this.settings.layoutBorder > 0)
      return weather.data.slice(0, -this.settings.layoutBorder);

    return weather.data;
  });

  weatherHexagons = $derived(
    chunkArray(this.weatherDataInUse, this.settings.roundsPerHexagon),
  );

  // Calculate the width of a hexagon (point to point)
  hexagonWidth = $derived(
    (this.settings.roundsPerHexagon + this.settings.hexagonBorder) *
      this.STITCH_SIZE *
      1.99, // Slightly less than 2 to prevent gaps due to... anti-aliasing?
  );

  // Calculate the height of a hexagon (flat to flat)
  hexagonHeight = $derived(
    (this.hexagonWidth * Math.sqrt(3)) / 2, // This gives us the proper height for tessellation
  );

  layoutBorderWidth = $derived(this.settings.layoutBorder * this.STITCH_SIZE);

  numberOfHexagonsWithWeatherData = $derived(
    Math.ceil(this.weatherDataInUse.length / this.settings.roundsPerHexagon),
  );

  hexagonsPerTwoRows = $derived(this.settings.columns * 2 + 1);

  pairsOfFullRows = $derived(
    Math.floor(this.numberOfHexagonsWithWeatherData / this.hexagonsPerTwoRows),
  );

  // Helper constants for clarity
  longRowSize = $derived(this.settings.columns + 1);
  shortRowSize = $derived(this.settings.columns);

  // The number of hexagons with weather data left over after filling full pairs of rows.
  remainder = $derived(
    this.numberOfHexagonsWithWeatherData % this.hexagonsPerTwoRows,
  );

  // The total number of rows.
  rows = $derived(
    this.pairsOfFullRows * 2 +
      (this.remainder === 0 ? 0 : this.remainder < this.longRowSize ? 1 : 2),
  );

  // Determine the size of the very last row based on the total row count.
  hexagonsInLastRow = $derived(
    this.rows === 0
      ? 0
      : this.rows % 2 === 0
        ? this.longRowSize
        : this.shortRowSize,
  );

  // Find how many hexagons with weather data are actually in that last row.
  hexagonsInLastRowWithWeatherData = $derived.by(() => {
    if (this.remainder === 0) {
      // If no remainder, the last row is a full, short row (unless there's no data).
      return this.numberOfHexagonsWithWeatherData > 0
        ? this.hexagonsInLastRow
        : 0;
    }
    // If remainder fits in the first new row (a long one).
    if (this.remainder < this.hexagonsInLastRow) {
      return this.remainder;
    }

    // If remainder spills over into the second new row (a short one).
    const remainder =
      this.remainder - this.hexagonsPerTwoRows + this.hexagonsInLastRow;
    if (remainder < 0) return this.longRowSize + remainder;
    return remainder;
  });

  // The empty hexagons are now a simple subtraction.
  hexagonsWithNoWeatherData = $derived.by(() => {
    const emptyHexagons =
      this.hexagonsInLastRow - this.hexagonsInLastRowWithWeatherData;
    if (emptyHexagons === this.longRowSize) return 0;
    return emptyHexagons;
  });

  // 5. Finally, calculate the total hexagon slots with the corrected logic for odd rows.
  totalHexagons = $derived(
    this.rows % 2 === 0
      ? (this.rows / 2) * this.hexagonsPerTwoRows
      : Math.floor(this.rows / 2) * this.hexagonsPerTwoRows +
          this.hexagonsInLastRow,
  );

  width = $derived(
    (this.settings.columns + 1) * this.hexagonWidth +
      this.layoutBorderWidth * 2,
  );

  height = $derived(
    this.rows * this.hexagonHeight +
      this.hexagonHeight / 2 +
      this.layoutBorderWidth * 2,
  );

  totalRounds = $derived(
    this.totalHexagons *
      (this.settings.roundsPerHexagon + this.settings.hexagonBorder),
  );

  targets = $derived(
    gauges.allCreated
      .map((n) => n.targets)
      .flat()
      .filter((n) => this.settings.selectedTarget.includes(n.id)),
  );

  // *******************
  // Extra (non-gauge) colors and their yarn details
  // *******************

  extraColorDetails = $state<ExtraColorDetails>({});

  extraColors = $derived<PreviewExtraColor[]>(
    resolveExtraColors(
      [
        {
          role: 'accent',
          label: 'Accent Color (for borders and additional rounds)',
          hex: this.settings.additionalRoundsColor,
          inUse: true,
        },
      ],
      this.extraColorDetails,
    ),
  );

  // *******************
  // URL hash derived from settings
  // *******************
  hash = $derived.by(() => {
    let hash = '&';
    hash += `${this.id}=`;
    hash += `${this.settings.selectedTarget}`;
    hash += '(';
    hash += `${this.settings.roundsPerHexagon}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.columns}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.hexagonBorder}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.layoutBorder}${CHARACTERS_FOR_URL_HASH.separator}${(chroma(this.settings.additionalRoundsColor).hex() as NonNullable<Color['hex']>).substring(1)}`;
    hash += ')';
    return hash;
  });

  // *******************
  // Method for loading settings from a url hash string
  // *******************
  load(hash: string) {
    const openParen = hash.indexOf('(');
    const closeParen = hash.indexOf(')');

    // If either parenthesis is missing or in the wrong order, stop
    if (openParen === -1 || closeParen === -1 || closeParen < openParen) return;

    // Extract the part before the parentheses as targets
    const targets = hash.substring(0, openParen);
    this.settings.selectedTarget = targets as WeatherParam['id'];

    // Set the current active id to this
    previews.activeId = this.id;

    // Extract the content inside the parentheses
    const innerContent = hash.substring(openParen + 1, closeParen);

    // Split the content by known separators
    const separators = [
      CHARACTERS_FOR_URL_HASH.separator,
      CHARACTERS_FOR_URL_HASH.separator_alt,
    ];

    let parts = null;

    for (const sep of separators) {
      if (innerContent.includes(sep)) {
        parts = innerContent.split(sep);
        break;
      }
    }

    // If no valid separator found or no parts, stop
    if (!parts || !parts.length) return;

    // Destructure parts into named settings
    const [
      roundsPerHexagon,
      columns,
      hexagonBorder,
      layoutBorder,
      additionalRoundsColor,
    ] = parts;

    // Try parsing each setting safely
    if (Number.isFinite(+roundsPerHexagon))
      this.settings.roundsPerHexagon = +roundsPerHexagon;
    if (Number.isFinite(+columns)) this.settings.columns = +columns;
    if (Number.isFinite(+hexagonBorder))
      this.settings.hexagonBorder = +hexagonBorder;
    if (Number.isFinite(+layoutBorder))
      this.settings.layoutBorder = +layoutBorder;

    // For color, ensure it's a valid string and try to parse it with chroma
    if (
      typeof additionalRoundsColor !== 'undefined' &&
      additionalRoundsColor !== null &&
      additionalRoundsColor !== ''
    ) {
      try {
        this.settings.additionalRoundsColor = chroma(
          additionalRoundsColor,
        ).hex() as NonNullable<Color['hex']>;
      } catch {
        console.warn('Invalid color value in hash:', additionalRoundsColor);
      }
    }
  }
}

export const hexagonRoundsPreview = new HexagonRoundsPreviewClass();
