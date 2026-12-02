import { CHARACTERS_FOR_URL_HASH } from '#lib/constants/page-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { squareRoundPieces } from '#lib/utils/yarn-pieces.js';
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

interface SquareRoundsPreviewSettings extends BasePreviewSettings {
  selectedTarget: WeatherParam['id'];
  daysPerSquare: number;
  columns: number;
  additionalRoundsColor: NonNullable<Color['hex']>;
  squareBorder: number;
  layoutBorder: number;
}

export interface SquareRoundsSection {
  x: number;
  y: number;
  width: number;
  height: number;
  isWeather: boolean;
  dayIndex: number;
  color: Color['hex'];
}

export class SquareRoundsPreviewClass {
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
  name = 'Square Rounds';

  id = 'sqrd';

  svg = $state<SVGSVGElement | null>(null);

  img = {
    light: './images/preview_icons/Square Rounds.png',
    dark: './images/preview_icons/Square Rounds White.png',
  };

  wpTagId = 14;

  wpTagSlug = 'square-rounds';

  settingsComponent = Settings;

  previewComponent = Preview;

  sections = $state<SquareRoundsSection[]>([]);

  /**
   * What the preview draws in each color, for Yarn Needed. The last `layoutBorder`
   * days are only drawn as the layout's border rings, not in `sections`, so as
   * border they're left out ("Border and joining yarn aren't included").
   */
  get yarnPieces() {
    return squareRoundPieces(this.sections, this.STITCH_SIZE);
  }

  /** What "Yarn per ..." calls one of the days' pieces */
  get yarnUnit(): YarnUnit {
    return 'round';
  }

  STITCH_SIZE = 10;

  // *******************
  // User settings properties
  // *******************
  settings = $state<SquareRoundsPreviewSettings>({
    selectedTarget: 'tmax',
    daysPerSquare: 13,
    columns: 4,
    additionalRoundsColor: '#f0f3f3' as NonNullable<Color['hex']>,
    squareBorder: 0,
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

  weatherSquares = $derived(
    chunkArray(this.weatherDataInUse, this.settings.daysPerSquare),
  );

  squareSize = $derived(
    (this.settings.daysPerSquare + this.settings.squareBorder) *
      this.STITCH_SIZE *
      2,
  );

  numberOfSquaresWithWeatherData = $derived(
    Math.ceil(this.weatherDataInUse.length / this.settings.daysPerSquare),
  );

  rows = $derived(
    Math.ceil(this.numberOfSquaresWithWeatherData / this.settings.columns),
  );

  totalSquares = $derived(this.rows * this.settings.columns);

  extraSquares = $derived(
    this.totalSquares - this.numberOfSquaresWithWeatherData,
  );

  layoutBorderWidth = $derived(this.settings.layoutBorder * this.STITCH_SIZE);

  width = $derived(
    this.settings.columns * this.squareSize + this.layoutBorderWidth * 2,
  );

  height = $derived(this.rows * this.squareSize + this.layoutBorderWidth * 2);

  totalRounds = $derived(
    this.totalSquares *
      (this.settings.daysPerSquare + this.settings.squareBorder),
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
    hash += `${this.settings.daysPerSquare}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.columns}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.squareBorder}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.layoutBorder}${CHARACTERS_FOR_URL_HASH.separator}${(chroma(this.settings.additionalRoundsColor).hex() as NonNullable<Color['hex']>).substring(1)}`;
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

    // If no valid separator found or not enough parts, stop
    if (!parts || parts.length < 5) return;

    // Destructure parts into named settings
    const [
      daysPerSquare,
      columns,
      squareBorder,
      layoutBorder,
      additionalRoundsColor,
    ] = parts;

    // Try parsing each setting safely
    if (Number.isFinite(+daysPerSquare))
      this.settings.daysPerSquare = +daysPerSquare;
    if (Number.isFinite(+columns)) this.settings.columns = +columns;
    if (Number.isFinite(+squareBorder))
      this.settings.squareBorder = +squareBorder;
    if (Number.isFinite(+layoutBorder))
      this.settings.layoutBorder = +layoutBorder;

    try {
      this.settings.additionalRoundsColor = chroma(
        additionalRoundsColor,
      ).hex() as NonNullable<Color['hex']>;
    } catch {
      console.warn('Invalid color value in hash:', additionalRoundsColor);
    }
  }
}

export const squareRoundsPreview = new SquareRoundsPreviewClass();
