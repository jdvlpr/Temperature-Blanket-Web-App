import { CHARACTERS_FOR_URL_HASH } from '#lib/constants/page-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { splitRoundPieces } from '#lib/utils/yarn-pieces.js';
import type { YarnUnit } from '#lib/utils/yarn-needed.js';
import type { BasePreviewSettings } from '#lib/types/preview-types.js';
import type { Color } from '#lib/types/yarn-types.js';
import type { WeatherParam } from '#lib/types/gauge-types.js';
import {
  getDaysInLongestMonth,
  getFactors,
  getPossibleDimensions,
  setTargets,
  weatherMonthsData,
} from '#lib/utils/preview-utils.svelte.js';
import { getMiddleValueOfArray } from '#lib/utils/number-utils.js';
import {
  resolveExtraColors,
  type ExtraColorDetails,
  type PreviewExtraColor,
} from '#lib/utils/extra-colors-utils.js';
import chroma from 'chroma-js';
import Preview from './Preview.svelte';
import Settings from './Settings.svelte';

interface SplitMonthSquaresPreviewSettings extends BasePreviewSettings {
  leftTarget: WeatherParam['id'];
  rightTarget: WeatherParam['id'];
  dimensions: string;
  additionalRoundsColor: NonNullable<Color['hex']>;
  additionalRoundsPerSquare: number;
}

export interface SplitMonthSquaresSection {
  /** How wide the round is, in drawing units (it grows round by round) */
  width: number;
  isWeather: boolean;
  dayIndex: number;
  sides: { color: Color['hex']; points: string }[];
}

export class SplitMonthSquaresPreviewClass {
  constructor() {
    $effect.root(() => {
      // If a gauge is created or deleted, handle updating the available weather parameter targets
      $effect(() => {
        if (gauges.allCreated.length) {
          this.settings.leftTarget = setTargets(this.settings.leftTarget);
          this.settings.rightTarget = setTargets(this.settings.rightTarget);
        }
      });

      // If a new weather search happens, and the current dimensions are not possible, set new dimensions
      $effect(() => {
        if (
          weather.data.length &&
          !this.possibleDimensions.includes(this.settings.dimensions)
        )
          this.settings.dimensions = getMiddleValueOfArray(
            this.possibleDimensions,
          );
      });
    });
  }

  // *******************
  // Constant properties
  // *******************
  name = 'Split Month Squares';

  id = 'smsq';

  svg = $state<SVGSVGElement | null>(null);

  img = {
    light: './images/preview_icons/smsq_black.png',
    dark: './images/preview_icons/smsq_white.png',
  };

  wpTagId = 10;

  wpTagSlug = 'split-month-squares';

  settingsComponent = Settings;

  previewComponent = Preview;

  sections = $state<SplitMonthSquaresSection[]>([]);

  /** What the preview draws in each color, for Yarn Needed */
  get yarnPieces() {
    return splitRoundPieces(
      this.sections.map((round) => ({
        width: round.width,
        isWeather: round.isWeather,
        dayIndex: round.dayIndex,
        colors: round.sides.map((side) => side.color),
      })),
      this.STITCH_SIZE,
    );
  }

  /** What "Yarn per ..." calls one of the days' pieces */
  get yarnUnit(): YarnUnit {
    return weather.grouping === 'week' ? 'week' : 'round';
  }

  STITCH_SIZE = 10;

  // *******************
  // User settings properties
  // *******************
  settings = $state<SplitMonthSquaresPreviewSettings>({
    leftTarget: 'tmin',
    rightTarget: 'tmax',
    dimensions: '3x4',
    additionalRoundsColor: '#f0f3f3',
    additionalRoundsPerSquare: 1,
    useSeasonTargets: false,
  });

  // *******************
  // Derived properties
  // *******************

  weatherMonths = $derived(weatherMonthsData({ weatherData: weather.data }));

  factors = $derived(getFactors({ length: this.weatherMonths.length }));

  possibleDimensions = $derived(
    getPossibleDimensions({ factors: this.factors }),
  );

  daysInLongestMonth = $derived(getDaysInLongestMonth(this.weatherMonths));

  roundsPerSquare = $derived(
    this.daysInLongestMonth + this.settings.additionalRoundsPerSquare,
  );

  squareSize = $derived(this.roundsPerSquare * 2 * this.STITCH_SIZE);

  dimensionsWidth = $derived(+this.settings.dimensions.split('x')[0]);

  dimensionsHeight = $derived(+this.settings.dimensions.split('x')[1]);

  width = $derived(
    this.dimensionsWidth * this.squareSize + this.STITCH_SIZE / 2,
  );

  height = $derived(
    this.dimensionsHeight * this.squareSize + this.STITCH_SIZE / 2,
  );

  targets = $derived(
    gauges.allCreated
      .flatMap((n) => n.targets)
      .filter(
        (n) =>
          this.settings.rightTarget === n.id ||
          this.settings.leftTarget === n.id,
      ),
  );

  details = $derived({ roundsPerSquare: this.roundsPerSquare });

  totalRounds = $derived(this.weatherMonths.length * this.roundsPerSquare);

  // *******************
  // Extra (non-gauge) colors and their yarn details
  // *******************

  extraColorDetails = $state<ExtraColorDetails>({});

  extraColors = $derived<PreviewExtraColor[]>(
    resolveExtraColors(
      [
        {
          role: 'accent',
          label: 'Accent Color (for additional rounds)',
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
    hash += `${this.settings.leftTarget}${this.settings.rightTarget}(${this.settings.dimensions}${CHARACTERS_FOR_URL_HASH.separator}${
      this.settings.additionalRoundsPerSquare
    }${CHARACTERS_FOR_URL_HASH.separator}${chroma(this.settings.additionalRoundsColor).hex().substring(1)})`;
    return hash;
  });

  // *******************
  // Method for loading settings from a url hash string
  // *******************
  load(hash: string) {
    const startIndex: number[] = [],
      endIndex: number[] = [];
    const separatorIndex: number[] = [];
    for (let i = 0; i < hash.length; i++) {
      if (hash[i] === '(') startIndex.push(i);
      if (
        hash[i] === CHARACTERS_FOR_URL_HASH.separator ||
        hash[i] === CHARACTERS_FOR_URL_HASH.separator_alt
      )
        separatorIndex.push(i);
      if (hash[i] === ')') endIndex.push(i);
    }
    if (!startIndex.length || !separatorIndex.length || !endIndex.length)
      return; // format of hash was wrong, so stop processing

    // targets
    const targets = hash.substring(0, startIndex[0]).match(/.{1,4}/g);
    if (!targets) return; // format of hash was wrong, so stop processing
    this.settings.leftTarget = targets[0] as WeatherParam['id'];
    this.settings.rightTarget = targets[1] as WeatherParam['id'];

    this.settings.dimensions = hash.substring(
      startIndex[0] + 1,
      separatorIndex[0],
    );
    this.settings.dimensions = this.settings.dimensions.replace('×', 'x'); // sometimes firefox formated this as multiplcation sign
    this.settings.additionalRoundsPerSquare = +hash.substring(
      separatorIndex[0] + 1,
      separatorIndex[1],
    );
    this.settings.additionalRoundsColor = chroma(
      hash.substring(separatorIndex[1] + 1, endIndex[0]),
    ).hex() as NonNullable<Color['hex']>;

    previews.activeId = this.id;
  }
}

export const splitMonthSquaresPreview = new SplitMonthSquaresPreviewClass();
