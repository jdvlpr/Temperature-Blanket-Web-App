import { CHARACTERS_FOR_URL_HASH } from '#lib/constants/page-constants.js';
import { gauges } from '#lib/state/gauges-state.svelte.js';
import { previews } from '#lib/state/preview-state.svelte.js';
import { project } from '#lib/state/project-state.svelte.js';
import { weather } from '#lib/state/weather-state.svelte.js';
import { equalPieces } from '#lib/utils/yarn-pieces.js';
import type { YarnUnit } from '#lib/utils/yarn-needed.js';
import type { BasePreviewSettings } from '#lib/types/preview-types.js';
import type { Color } from '#lib/types/yarn-types.js';
import type { WeatherParam } from '#lib/types/gauge-types.js';
import { setTargets } from '#lib/utils/preview-utils.svelte.js';
import { upToDate } from '#lib/utils/other-utils.js';
import Preview from './Preview.svelte';
import Settings from './Settings.svelte';

interface ChevronsPreviewSettings extends BasePreviewSettings {
  selectedTargets: WeatherParam['id'][];
  chevronsPerRow: number;
  chevronSideLength: number;
}

export interface ChevronsSection {
  color: Color['hex'];
  p: string;
  dayIndex: number;
}

export class ChevronsPreviewClass {
  constructor() {
    $effect.root(() => {
      // If a gauge is created or deleted, handle updating the available weather parameter targets
      $effect(() => {
        if (gauges.allCreated.length) {
          this.settings.selectedTargets = setTargets(
            this.settings.selectedTargets,
          );
        }
      });
    });
  }

  // *******************
  // Constant properties
  // *******************
  name = 'Chevrons';

  id = 'chev';

  svg = $state<SVGSVGElement | null>(null);

  img = {
    light: './images/preview_icons/Chevrons.png',
    dark: './images/preview_icons/Chevrons White.png',
  };

  wpTagId = 7;

  wpTagSlug = 'chevrons';

  settingsComponent = Settings;

  previewComponent = Preview;

  sections = $state<ChevronsSection[][]>([]);

  /** What the preview draws in each color, for Yarn Needed */
  get yarnPieces() {
    return equalPieces(this.sections.flat());
  }

  /** What "Yarn per ..." calls one of the days' pieces */
  get yarnUnit(): YarnUnit {
    return 'day';
  }

  ROW_HEIGHT = 5;

  // *******************
  // User settings properties
  // *******************
  settings = $state<ChevronsPreviewSettings>({
    selectedTargets: ['tmax'],
    chevronsPerRow: 30,
    chevronSideLength: 32,
    useSeasonTargets: false,
  });

  // *******************
  // Derived properties
  // *******************
  chevronSideLength = $derived(this.settings.chevronSideLength * Math.sqrt(2));

  chevronHeight = $derived(this.chevronSideLength / 2);

  width = $derived(this.settings.chevronsPerRow * this.chevronSideLength);

  height = $derived(
    this.ROW_HEIGHT * weather.data?.length +
      this.ROW_HEIGHT * this.settings.selectedTargets.length +
      this.settings.chevronSideLength,
  );

  targets = $derived(
    gauges.allCreated
      .map((n) => n.targets)
      .flat()
      .filter((n) => this.settings.selectedTargets.includes(n.id)),
  );

  details = $derived({
    rows: weather.data?.length * this.settings.selectedTargets.length,
  });

  // *******************
  // URL hash derived from settings
  // *******************
  hash = $derived.by(() => {
    let hash = '&';
    hash += `${this.id}=`;
    hash += `${this.settings.selectedTargets.join('')}(${this.settings.chevronsPerRow}${CHARACTERS_FOR_URL_HASH.separator}${
      this.settings.chevronSideLength
    })`;
    return hash;
  });

  // *******************
  // Method for loading settings from a url hash string
  // *******************
  load(hash: string) {
    let startIndex, endIndex, separatorIndex;
    for (let i = 0; i < hash.length; i++) {
      if (hash[i] === '(') startIndex = i;
      if (
        hash[i] === CHARACTERS_FOR_URL_HASH.separator ||
        hash[i] === CHARACTERS_FOR_URL_HASH.separator_alt
      )
        separatorIndex = i;
      if (hash[i] === ')') endIndex = i;
    }
    if (!startIndex || !separatorIndex || !endIndex) return; // format of hash was wrong, so stop processing
    const params = hash.substring(0, startIndex).match(/.{1,4}/g);
    if (params) this.settings.selectedTargets = params as WeatherParam['id'][];
    this.settings.chevronsPerRow = +hash.substring(
      startIndex + 1,
      separatorIndex,
    );
    this.settings.chevronSideLength = +hash.substring(
      separatorIndex + 1,
      endIndex,
    );
    if (!upToDate(project.onLoaded.version, '1.747'))
      this.settings.chevronSideLength = Math.round(
        (this.settings.chevronSideLength / 2) * Math.sqrt(2),
      ); // Version 1.747 changed chevronWidth to the length of each side of the chevron
    previews.activeId = this.id;
  }
}

export const chevronsPreview = new ChevronsPreviewClass();
