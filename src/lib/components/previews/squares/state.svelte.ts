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
  getMonthSepparatorIndexes,
  getSquareSectionTargetIds,
  setSecondaryTargets,
  setTargets,
} from '#lib/utils/preview-utils.svelte.js';
import { getWeatherTargets } from '#lib/utils/weather-utils.svelte.js';
import {
  resolveExtraColors,
  type ExtraColorDetails,
  type PreviewExtraColor,
} from '#lib/utils/extra-colors-utils.js';
import chroma from 'chroma-js';
import Preview from './Preview.svelte';
import Settings from './Settings.svelte';

interface SquaresPreviewSettings extends BasePreviewSettings {
  primaryTarget: WeatherParam['id'];
  squareSize: number;
  columns: number;
  secondaryTargets: SecondaryTarget[];
  squaresAtBeginning: number;
  squaresBetweenMonthsCount: number;
  joinStitches: number;
  joinColor: NonNullable<Color['hex']>;
  additionalSquaresColor: NonNullable<Color['hex']>;
  primaryTargetAsBackup: boolean;
}

export interface SquaresSection {
  isWeatherSquare: boolean;
  dayIndex: number;
  color: NonNullable<Color['hex']>;
  x: number;
  y: number;
}

export class SquaresPreviewClass {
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
    });
  }

  // *******************
  // Constant properties
  // *******************

  id = 'sqrs';

  name = 'Squares';

  svg = $state<SVGSVGElement | null>(null);

  img = $state({
    light: './images/preview_icons/Squares.png',
    dark: './images/preview_icons/Squares White.png',
  });

  wpTagId = 3;

  wpTagSlug = 'squares';

  previewComponent = Preview;

  settingsComponent = Settings;

  SQUARE_SECTION_SIZE = 10;

  sections = $state<SquaresSection[][]>([]);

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
    return 'square';
  }

  // *******************
  // User settings properties
  // *******************

  settings = $state<SquaresPreviewSettings>({
    primaryTarget: 'tmax',
    squareSize: 3,
    columns: 17,
    secondaryTargets: [],
    squaresAtBeginning: 0,
    squaresBetweenMonthsCount: 0,
    additionalSquaresColor: '#f0f3f3',
    primaryTargetAsBackup: true,
    joinStitches: 0,
    joinColor: '#e8e3e2',
    useSeasonTargets: false,
  });

  // *******************
  // Derived properties
  // *******************

  monthSepparatorSquaresIndexes = $derived.by(() => {
    if (this.settings.squaresBetweenMonthsCount === 0) return [];
    const squaresIndexes: number[] = [];
    let monthSepparatorIndexes = getMonthSepparatorIndexes();
    monthSepparatorIndexes = monthSepparatorIndexes.map(
      (n) => n + this.settings.squaresAtBeginning,
    );
    monthSepparatorIndexes.forEach((spaceIndex, index) => {
      for (let i = 0; i < this.settings.squaresBetweenMonthsCount; i++) {
        squaresIndexes.push(
          spaceIndex + i + index * this.settings.squaresBetweenMonthsCount,
        );
      }
    });
    return squaresIndexes;
  });

  squaresCreatedCount = $derived(
    weather.data?.length +
      this.monthSepparatorSquaresIndexes.length +
      this.settings.squaresAtBeginning,
  );

  rows = $derived(Math.ceil(this.squaresCreatedCount / this.settings.columns));

  squaresTotalCount = $derived(this.settings.columns * this.rows);

  additionalSquaresAtBeginningIndexes = $derived.by(() => {
    const indexes = [];
    for (let i = 0; i < this.settings.squaresAtBeginning; i++) {
      indexes.push(i);
    }
    return indexes;
  });

  additionalSquaresAtEndIndexes = $derived.by(() => {
    const squares = [];
    for (
      let position = this.squaresCreatedCount;
      position < this.squaresTotalCount;
      position++
    ) {
      squares.push(position);
    }
    return squares;
  });

  additionalSquaresIndexes = $derived(
    this.additionalSquaresAtBeginningIndexes
      .concat(this.monthSepparatorSquaresIndexes)
      .concat(this.additionalSquaresAtEndIndexes),
  );

  joinWidth = $derived(
    this.settings.joinStitches *
      2 *
      this.SQUARE_SECTION_SIZE *
      this.settings.columns,
  );

  width = $derived(
    this.settings.columns *
      this.SQUARE_SECTION_SIZE *
      this.settings.squareSize +
      this.joinWidth,
  );

  joinHeight = $derived(
    this.settings.joinStitches * 2 * this.SQUARE_SECTION_SIZE * this.rows,
  );

  height = $derived(
    this.rows * this.SQUARE_SECTION_SIZE * this.settings.squareSize +
      this.joinHeight,
  );

  details = $derived({
    rows: this.rows,
    additionalSquares: this.additionalSquaresIndexes.length,
  });

  filterTargets = $derived([
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- not state: used once and dropped
    ...new Set(
      getSquareSectionTargetIds(
        this.settings.squareSize * this.settings.squareSize,
        this.settings.primaryTarget,
        this.settings.secondaryTargets,
      ),
    ),
  ]);

  targets = $derived(
    getWeatherTargets({
      weatherParameters: this.filterTargets.reduce(
        (a, v) => ({ ...a, [v]: true }),
        {},
      ),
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
          label: 'Accent Color (for additional squares)',
          hex: this.settings.additionalSquaresColor,
          inUse:
            this.additionalSquaresIndexes.length > 0 ||
            this.settings.squaresBetweenMonthsCount > 0,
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

  // *******************
  // URL hash derived from settings
  // *******************
  hash = $derived.by(() => {
    let hash = '&';
    hash += `${this.id}=`;
    hash += `${this.settings.primaryTarget}(${this.settings.squareSize}${CHARACTERS_FOR_URL_HASH.separator}${this.settings.columns}${
      CHARACTERS_FOR_URL_HASH.separator
    }${this.settings.squaresBetweenMonthsCount}${CHARACTERS_FOR_URL_HASH.separator}${chroma(
      this.settings.additionalSquaresColor,
    )
      .hex()
      .substring(1)})`;

    if (this.settings.primaryTargetAsBackup) hash += '1';
    else hash += '0';

    hash += `${this.settings.squaresAtBeginning}!`;

    if (this.settings.secondaryTargets.length) {
      this.settings.secondaryTargets.forEach((item) => {
        hash += `${item.targetId}(${item.indexes.join(CHARACTERS_FOR_URL_HASH.separator)})`;
      });
    }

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
    // SquareSize
    this.settings.squareSize = +hash.substring(
      startIndex[0] + 1,
      separatorIndex[0],
    );
    // Columns
    this.settings.columns = +hash.substring(
      separatorIndex[0] + 1,
      separatorIndex[1],
    );

    // Layout
    if (
      hash.substring(separatorIndex[1] + 1, separatorIndex[2]).length > 1 &&
      +hash.substring(separatorIndex[1] + 1, separatorIndex[1] + 2) === 0
    )
      this.settings.squaresBetweenMonthsCount = +hash.substring(
        separatorIndex[1] + 2,
        separatorIndex[2],
      );
    else if (
      hash.substring(separatorIndex[1] + 1, separatorIndex[2]).length >= 1
    )
      this.settings.squaresBetweenMonthsCount = +hash.substring(
        separatorIndex[1] + 1,
        separatorIndex[2],
      );

    this.settings.additionalSquaresColor = chroma(
      hash.substring(separatorIndex[2] + 1, endIndex[0]),
    ).hex() as NonNullable<Color['hex']>;

    // primarytargetAsBackup
    const _primaryTargetAsBackup = hash.substring(
      endIndex[0] + 1,
      endIndex[0] + 2,
    );
    if (_primaryTargetAsBackup === '0')
      this.settings.primaryTargetAsBackup = false;
    else this.settings.primaryTargetAsBackup = true;

    // Squares at beginning
    if (exclamationIndex.length) {
      const squaresAtBeginning = +hash.substring(
        endIndex[0] + 2,
        exclamationIndex[0],
      );
      if (typeof squaresAtBeginning === 'number') {
        this.settings.squaresAtBeginning = squaresAtBeginning;
      }
    }

    // Secondary Targets
    if (startIndex.length > 1) {
      for (let i = 1; i < startIndex.length; i++) {
        let targetIdStr = hash.substring(startIndex[i] - 4, startIndex[i]);
        if (targetIdStr === 'time') targetIdStr = 'dayt'; // Bug fix in 1.67 (previous id was 'daytime' so it got cut off because it wasn't four characters long)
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
            secondaryParamSeparatorIndex[positionIndex] || endIndex[i];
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
    if (exclamationIndex.length > 1) {
      const currentIndex = exclamationIndex[1] + 1;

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

export const squaresPreview = new SquaresPreviewClass();
