import Preview from '#lib/components/previews/calendar/Preview.svelte';
import Settings from '#lib/components/previews/calendar/Settings.svelte';
import { CHARACTERS_FOR_URL_HASH } from '#lib/constants/page-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { equalPieces } from '#lib/utils/yarn-pieces.js';
import type { YarnUnit } from '#lib/utils/yarn-needed.js';
import type {
  BasePreviewSettings,
  SecondaryTarget,
} from '#lib/types/preview-types.js';
import type { Color } from '#lib/types/yarn-types.js';
import type { WeatherParam } from '#lib/types/gauge-types.js';
import {
  getDaysInLongestMonth,
  getFactors,
  getPossibleDimensions,
  getSquareSectionTargetIds,
  setSecondaryTargets,
  setTargets,
  weatherMonthsData,
} from '#lib/utils/preview-utils.svelte.js';
import { getMiddleValueOfArray } from '#lib/utils/number-utils.js';
import { getWeatherTargets } from '#lib/utils/weather-utils.svelte.js';
import {
  resolveExtraColors,
  type ExtraColorDetails,
  type PreviewExtraColor,
} from '#lib/utils/extra-colors-utils.js';
import chroma from 'chroma-js';

interface CalendarPreviewSettings extends BasePreviewSettings {
  primaryTarget: WeatherParam['id'];
  squareSize: number;
  secondaryTargets: SecondaryTarget[];
  dimensions: string;
  weekStartCode: number;
  monthPadding: boolean;
  additionalSquaresColor: NonNullable<Color['hex']>;
  primaryTargetAsBackup: number;
  joinStitches: number;
  joinColor: NonNullable<Color['hex']>;
}

export interface CalendarSection {
  color: NonNullable<Color['hex']>;
  x: number;
  y: number;
  isWeatherSquare: boolean;
  dayIndex: number;
}

export class CalendarPreviewClass {
  constructor() {
    $effect.root(() => {
      // If a gauge is created or deleted, handle updating the available weather parameter targets
      $effect(() => {
        if (gauges.allCreated.length) {
          this.settings.primaryTarget = setTargets(this.settings.primaryTarget);
          this.settings.secondaryTargets = setTargets(
            this.settings.secondaryTargets,
          );
        }
      });

      // If the weather data is grouped by week, then update the start of the week to match the start of the month grouping day
      $effect(() => {
        if (weather.grouping === 'week')
          this.settings.weekStartCode = weather.monthGroupingStartDay;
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

  squareSectionSize = 10;

  weekLength = 7;

  id = 'clnr';

  name = 'Calendar';

  sections = $state<CalendarSection[][]>([]);

  /** What the preview draws in each color, for Yarn Needed */
  get yarnPieces() {
    return equalPieces(
      this.sections.flat().map((cell) => ({
        dayIndex: cell.dayIndex,
        color: cell.color,
        counts: cell.isWeatherSquare,
      })),
    );
  }

  /** What "Yarn per ..." calls one of the days' pieces */
  get yarnUnit(): YarnUnit {
    return weather.grouping === 'week' ? 'week' : 'square';
  }

  svg = $state<SVGSVGElement | null>(null);

  img = $state({
    light: './images/preview_icons/Calendar.png',
    dark: './images/preview_icons/Calendar White.png',
  });

  wpTagId = 6;

  wpTagSlug = 'calendar';

  previewComponent = Preview;

  settingsComponent = Settings;

  // *******************
  // User settings properties
  // *******************

  settings = $state<CalendarPreviewSettings>({
    primaryTarget: 'tmax',
    squareSize: 3,
    secondaryTargets: [],
    dimensions: '3x4',
    weekStartCode: 1,
    monthPadding: false,
    additionalSquaresColor: '#f0f3f3',
    primaryTargetAsBackup: 1,
    joinStitches: 0,
    joinColor: '#e8e3e2',
    useSeasonTargets: false,
  });

  // *******************
  // Derived properties
  // *******************
  dimensionsWidth = $derived(+this.settings.dimensions.split('x')[0]);

  dimensionsHeight = $derived(+this.settings.dimensions.split('x')[1]);

  monthPadding = $derived(
    this.settings.monthPadding ? this.squareSectionSize : 0,
  );

  months = $derived(weatherMonthsData({ weatherData: weather.rawData }));

  factors = $derived(getFactors({ length: this.months.length }));

  possibleDimensions = $derived(
    getPossibleDimensions({ factors: this.factors }),
  );

  daysInLongestMonth = $derived(getDaysInLongestMonth(this.months));

  needsExtraWeek = $derived(
    this.months.some((month) => {
      if (month.days === 31) return month.start > 4;
      if (month.days === 30) return month.start > 5;
    }),
  );

  squaresPerMonth = $derived.by(() => {
    let days = this.daysInLongestMonth;
    if (this.needsExtraWeek) days += calendarPreview.weekLength;
    if (days % calendarPreview.weekLength === 0) return days;
    days =
      calendarPreview.weekLength - (days % calendarPreview.weekLength) + days;
    return days;
  });

  weeksInLongestMonth = $derived(
    this.squaresPerMonth / calendarPreview.weekLength,
  );

  extraSquares = $derived.by(() => {
    const data: number[] = [];
    const max = this.squaresPerMonth;
    this.months.forEach((month, index) => {
      const days = [
        ...weather.rawData.filter(
          (day) =>
            day.date.getUTCFullYear() === month.year &&
            day.date.getUTCMonth() === month.month,
        ),
      ];
      let start =
        month.start - this.settings.weekStartCode < 0
          ? calendarPreview.weekLength +
            (month.start - this.settings.weekStartCode)
          : month.start - this.settings.weekStartCode;
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const day = new Date(days[0].date);
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
      const startDay = new Date(
        Date.UTC(month.year, month.month, month.start + 1),
      );
      if (day.getUTCDate() > startDay.getUTCDate())
        start = day.getUTCDate() - 1 + start;
      const extra = max - days.length;
      for (let i = 0; i < extra; i += 1) {
        let value = i;
        const fromEnd = max - extra + i;
        if (i >= start) value = fromEnd; // from end
        if (start === 0 && i === 0) value = fromEnd; // The start of month is first of month, so go from end
        value += index * max;
        data.push(value);
      }
    });
    return data;
  });

  squareSectionsCount = $derived(
    this.settings.squareSize * this.settings.squareSize,
  );

  squareSectionParams = $derived(
    getSquareSectionTargetIds(
      this.squareSectionsCount,
      this.settings.primaryTarget,
      this.settings.secondaryTargets,
    ),
  );

  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
  filterTargets = $derived([...new Set(this.squareSectionParams)]);

  targets = $derived(
    getWeatherTargets({
      weatherParameters: this.filterTargets.reduce(
        (a, v) => ({ ...a, [v]: true }),
        {},
      ),
    }),
  );

  joinWidth = $derived(
    this.settings.joinStitches *
      2 *
      this.squareSectionSize *
      this.dimensionsWidth *
      this.weekLength,
  );

  width = $derived(
    this.dimensionsWidth *
      this.weekLength *
      this.settings.squareSize *
      this.squareSectionSize +
      this.dimensionsWidth * this.monthPadding +
      this.joinWidth,
  );

  extraWeekHeight = $derived(this.needsExtraWeek ? 1 : 0);

  joinHeight = $derived(
    this.settings.joinStitches *
      2 *
      this.squareSectionSize *
      this.dimensionsHeight *
      (this.weeksInLongestMonth + this.extraWeekHeight),
  );

  height = $derived(
    this.joinHeight +
      this.dimensionsHeight *
        (this.weeksInLongestMonth + this.extraWeekHeight) *
        this.settings.squareSize *
        calendarPreview.squareSectionSize +
      (this.dimensionsHeight - 1) * this.monthPadding -
      this.dimensionsHeight *
        this.settings.squareSize *
        calendarPreview.squareSectionSize,
  ); // I don't understand the minus bit at the end but it works

  // *******************
  // URL hash derived from settings
  // *******************

  // *******************
  // Extra (non-gauge) colors and their yarn details
  // *******************

  extraColorDetails = $state<ExtraColorDetails>({});

  extraColors = $derived<PreviewExtraColor[]>(
    resolveExtraColors(
      [
        {
          role: 'accent',
          label: 'Accent Color (for additional squares)',
          hex: this.settings.additionalSquaresColor,
          inUse: true,
        },
        {
          role: 'border',
          label: 'Border Color',
          hex: this.settings.joinColor,
          inUse: this.settings.joinStitches > 0,
        },
      ],
      this.extraColorDetails,
    ),
  );

  hash = $derived.by(() => {
    let hash = '&';
    hash += `${this.id}=`;

    hash += `${this.settings.primaryTarget}(${this.settings.squareSize}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.dimensions}${
      CHARACTERS_FOR_URL_HASH.separator
    }${this.settings.weekStartCode}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.monthPadding ? 1 : 0}${
      CHARACTERS_FOR_URL_HASH.separator
    }${chroma(this.settings.additionalSquaresColor).hex().substring(1)})`;

    hash += `${this.settings.primaryTargetAsBackup}`;

    if (this.settings.secondaryTargets) {
      this.settings.secondaryTargets.forEach((item) => {
        hash += `${item.targetId}(${item.indexes.join(CHARACTERS_FOR_URL_HASH.separator)})`;
      });
    }

    // Border around each square
    // e.g. `!3ff0000`
    if (this.settings.joinStitches > 0) {
      hash += `!${this.settings.joinStitches}${CHARACTERS_FOR_URL_HASH.separator}${chroma(
        this.settings.joinColor,
      )
        .hex()
        .substring(1)}`;
    }

    return hash;
  });

  // *******************
  // Method for loading settings from a url hash string
  // *******************
  load(hash: string) {
    const startIndex: number[] = [];
    const endIndex: number[] = [];
    const exclamationIndex: number[] = [];
    const separatorIndex: number[] = [];
    for (let i = 0; i < hash.length; i++) {
      if (hash[i] === '(') startIndex.push(i);
      if (
        hash[i] === CHARACTERS_FOR_URL_HASH.separator ||
        hash[i] === CHARACTERS_FOR_URL_HASH.separator_alt
      )
        separatorIndex.push(i);
      if (hash[i] === ')') endIndex.push(i);
      if (hash[i] === '!') exclamationIndex.push(i);
    }
    if (!startIndex || !separatorIndex || !endIndex) return; // format of hash was wrong, so stop processing

    this.settings.primaryTarget = hash.substring(
      0,
      startIndex[0],
    ) as WeatherParam['id'];
    this.settings.squareSize = +hash.substring(
      startIndex[0] + 1,
      separatorIndex[0],
    );
    this.settings.dimensions = hash.substring(
      separatorIndex[0] + 1,
      separatorIndex[1],
    );
    this.settings.dimensions = this.settings.dimensions.replace('×', 'x'); // sometimes firefox formated this as multiplcation sign
    this.settings.weekStartCode = +hash.substring(
      separatorIndex[1] + 1,
      separatorIndex[2],
    );
    this.settings.monthPadding = !!+hash.substring(
      separatorIndex[2] + 1,
      separatorIndex[3],
    );
    this.settings.additionalSquaresColor = chroma(
      hash.substring(separatorIndex[3] + 1, endIndex[0]),
    ).hex() as NonNullable<Color['hex']>;
    this.settings.primaryTargetAsBackup = +hash.substring(
      endIndex[0] + 1,
      endIndex[0] + 2,
    );
    // Secondary Targets
    if (startIndex.length > 1) {
      for (let i = 1; i < startIndex.length; i++) {
        let targetIdStr = hash.substring(startIndex[i] - 4, startIndex[i]);
        if (targetIdStr === 'time') targetIdStr = 'dayt'; // Bug fix in 1.67 (previous id was daytime so it got cut off)
        const targetId: WeatherParam['id'] = targetIdStr as WeatherParam['id'];
        const secondaryParamSeparatorIndex = separatorIndex.filter(
          (item) => item > startIndex[i] && item < endIndex[i],
        );
        let start = startIndex[i] + 1;
        for (
          let positionIndex = 0;
          positionIndex < secondaryParamSeparatorIndex.length + 1;
          positionIndex++
        ) {
          const end =
            typeof secondaryParamSeparatorIndex[positionIndex] === 'undefined'
              ? endIndex[i]
              : secondaryParamSeparatorIndex[positionIndex];
          const value = hash.substring(start, end);
          start = end + 1;
          this.settings.secondaryTargets =
            setSecondaryTargets(
              [targetId, +value],
              this.settings.secondaryTargets,
            ) || [];
        }
      }
    }

    // Stitches around each square (join stitches and join color)
    if (exclamationIndex.length) {
      // This is the first exclamation mark
      const currentIndex = exclamationIndex[0] + 1;

      // look for the divider
      let dividerIndex = hash.indexOf(
        CHARACTERS_FOR_URL_HASH.separator,
        currentIndex,
      );

      if (dividerIndex === -1) {
        // if no divider, look for the alt divider
        dividerIndex = hash.indexOf(
          CHARACTERS_FOR_URL_HASH.separator_alt,
          currentIndex,
        );
      }

      if (dividerIndex) {
        const joinStitches = +hash.substring(currentIndex, dividerIndex);
        if (typeof joinStitches === 'number') {
          this.settings.joinStitches = joinStitches;
        }

        // Get the color
        // The characters are from the divider position 'till the end of the hash
        const joinColor = chroma(
          hash.substring(dividerIndex + 1),
        ).hex() as NonNullable<Color['hex']>;
        if (chroma.valid(joinColor)) {
          this.settings.joinColor = joinColor;
        }
      }
    }

    previews.activeId = this.id;
  }
}

export const calendarPreview = new CalendarPreviewClass();
