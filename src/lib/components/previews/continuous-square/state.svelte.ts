import { CHARACTERS_FOR_URL_HASH } from '#lib/constants/page-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { equalPieces } from '#lib/utils/yarn-pieces.js';
import type { YarnUnit } from '#lib/utils/yarn-needed.js';
import type { BasePreviewSettings } from '#lib/types/preview-types.js';
import type { Color } from '#lib/types/yarn-types.js';
import type { WeatherParam } from '#lib/types/gauge-types.js';
import { displayNumber } from '#lib/utils/number-utils.js';
import { getWeatherTargets } from '#lib/utils/weather-utils.svelte.js';
import { setTargets } from '#lib/utils/preview-utils.svelte.js';
import {
  resolveExtraColors,
  type ExtraColorDetails,
  type PreviewExtraColor,
} from '#lib/utils/extra-colors-utils.js';
import chroma from 'chroma-js';
import Preview from './Preview.svelte';
import Settings from './Settings.svelte';

function getEndOfRoundStitch(round: number): number {
  if (round <= 1) return round * 4;
  return 4 * round + getEndOfRoundStitch(round - 1);
}

interface ContinuousSquarePreviewSettings extends BasePreviewSettings {
  selectedTarget: WeatherParam['id'];
  stitchesPerDay: number;
  extrasColor: NonNullable<Color['hex']>;
}

export interface ContinuousSquareSection {
  color: Color['hex'];
  x: number;
  y: number;
  isExtraStitch: boolean;
  dayIndex: number;
}

export class ContinuousSquarePreviewClass {
  constructor() {
    $effect.root(() => {
      // If a gauge is created or deleted, handle updating the available weather parameter targets
      $effect(() => {
        if (gauges.allCreated.length) {
          this.settings.selectedTarget = setTargets(
            this.settings.selectedTarget,
          );
        }
      });
    });
  }

  // *******************
  // Constant properties
  // *******************
  name = 'Continuous Square';

  id = 'cosq';

  svg = $state<SVGSVGElement | null>(null);

  img = {
    light: './images/preview_icons/cosq_black.png',
    dark: './images/preview_icons/cosq_white.png',
  };

  wpTagId = 8;

  wpTagSlug = 'continuous-square';

  settingsComponent = Settings;

  previewComponent = Preview;

  sections = $state<ContinuousSquareSection[]>([]);

  /** What the preview draws in each color, for Yarn Needed */
  get yarnPieces() {
    return equalPieces(
      this.sections.map((stitch) => ({
        dayIndex: stitch.dayIndex,
        color: stitch.color,
        counts: !stitch.isExtraStitch,
      })),
    );
  }

  /** What "Yarn per ..." calls one of the days' pieces */
  get yarnUnit(): YarnUnit {
    return 'day';
  }

  STITCH_SIZE = 5;

  // *******************
  // User settings properties
  // *******************
  settings = $state<ContinuousSquarePreviewSettings>({
    selectedTarget: 'tmax',
    stitchesPerDay: 28,
    extrasColor: '#f0f3f3',
    useSeasonTargets: false,
  });

  // *******************
  // Derived properties
  // *******************

  dayStitches = $derived(this.settings.stitchesPerDay * weather.data?.length);

  initialRounds = $derived.by(() => {
    let round = 1;
    for (let stitch = 1; stitch <= this.dayStitches; stitch += 1) {
      if (stitch === getEndOfRoundStitch(round) + 1) round += 1;
    }
    return round;
  });

  // The round the last day ends in: every day has all its stitches
  rounds = $derived(this.initialRounds);

  totalStitches = $derived(getEndOfRoundStitch(this.rounds));

  // Accent stitches that finish the last round
  countOfAdditionalStitches = $derived(this.totalStitches - this.dayStitches);

  details = $derived({
    rounds: this.rounds,
    countOfAdditionalStitches: this.countOfAdditionalStitches,
  });

  width = $derived(
    displayNumber(Math.sqrt(this.totalStitches) * this.STITCH_SIZE * 3),
  );

  height = $derived(
    displayNumber(Math.sqrt(this.totalStitches) * this.STITCH_SIZE * 3),
  );

  targets = $derived(
    getWeatherTargets({
      weatherParameters: { [this.settings.selectedTarget]: true },
    }),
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
          label: 'Accent Color (for additional stitches)',
          hex: this.settings.extrasColor,
          inUse: !!this.countOfAdditionalStitches,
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
    hash += this.settings.stitchesPerDay;
    if (this.details && this.details.countOfAdditionalStitches > 0)
      hash += `${CHARACTERS_FOR_URL_HASH.separator}${chroma(this.settings.extrasColor).hex().substring(1)}`;
    hash += ')';
    return hash;
  });

  // *******************
  // Method for loading settings from a url hash string
  // *******************
  load(hash: string) {
    let startIndex, separatorIndex, lengthEndIndex;

    for (let i = 0; i < hash.length; i++) {
      if (hash[i] === '(') startIndex = i;
      if (
        hash[i] === CHARACTERS_FOR_URL_HASH.separator ||
        hash[i] == CHARACTERS_FOR_URL_HASH.separator_alt
      )
        separatorIndex = i;
      if (hash[i] === ')') lengthEndIndex = i;
    }

    if (!startIndex || !lengthEndIndex) return; // format of hash was wrong, so stop processing

    const target = hash.substring(0, startIndex) as WeatherParam['id'];
    this.settings.selectedTarget = target;

    // stitches per day
    let stitchesPerDay: number;
    if (separatorIndex) {
      stitchesPerDay = +hash.substring(startIndex + 1, separatorIndex);
    } else {
      stitchesPerDay = +hash.substring(startIndex + 1, lengthEndIndex);
    }
    this.settings.stitchesPerDay = stitchesPerDay;

    // color
    let color = '';
    if (separatorIndex && lengthEndIndex) {
      color = hash.substring(separatorIndex + 1, lengthEndIndex);
    }
    if (chroma.valid(color))
      this.settings.extrasColor = chroma(color).hex() as NonNullable<
        Color['hex']
      >;

    previews.activeId = this.id;
  }
}

export const continuousSquarePreview = new ContinuousSquarePreviewClass();
