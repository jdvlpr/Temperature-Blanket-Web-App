<!-- Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)

This file is part of Temperature-Blanket-Web-App.

Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the Free Software Foundation, 
either version 3 of the License, or (at your option) any later version.

Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; 
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. 
See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App. 
If not, see <https://www.gnu.org/licenses/>. -->

<script lang="ts">
  import YarnNeededSummary from '#lib/components/YarnNeededSummary.svelte';
  import { withExtraColorDetails } from '#lib/utils/extra-colors-utils.js';
  import HelpIcon from '#lib/components/buttons/HelpIcon.svelte';
  import type { Color } from '#lib/types/yarn-types.js';
  import NumberInputButton from '#lib/components/buttons/NumberInputButton.svelte';
  import ToggleSwitch from '#lib/components/buttons/ToggleSwitch.svelte';
  import ToggleSwitchGroup from '#lib/components/buttons/ToggleSwitchGroup.svelte';
  import ChangeColor from '#lib/components/modals/ChangeColor.svelte';
  import PreviewInfo from '#lib/components/PreviewInfo.svelte';
  import SeasonEditor from '#lib/components/SeasonEditor.svelte';
  import SpanYarnColorSelectIcon from '#lib/components/SpanYarnColorSelectIcon.svelte';
  import { gauges } from '#lib/state/gauges-state.svelte.js';
  import { dialog } from '#lib/state/page-state.svelte.js';
  import { previews } from '#lib/state/preview-state.svelte.js';
  import { weather } from '#lib/state/weather-state.svelte.js';
  import { preferences } from '#lib/storage/preferences.svelte.js';
  import { capitalizeFirstLetter } from '#lib/utils/other-utils.js';
  import { formatDateRange } from '#lib/utils/seasons-utils.svelte.js';
  import { pluralize } from '#lib/utils/string-utils.js';
  import { PencilIcon } from '@lucide/svelte';
  import Preview from './Preview.svelte';
  import { rowsPreview } from './state.svelte';

  let targets = $derived(gauges.allCreated.map((n) => n.targets).flat());
  let seasons = $derived(preferences.value.seasons);
</script>

<PreviewInfo previewTitle={rowsPreview.name}>
  {#snippet description()}
    <p>
      Each {weather.grouping} is represented by a row of stitches, added from {#if rowsPreview.countOfAdditionalStitches}
        left to right and ‎{/if}top to bottom.
    </p>
  {/snippet}
  {#snippet details()}
    <p>
      There are <span class="font-semibold"
        >{rowsPreview.totalRows}
        {pluralize('row', rowsPreview.totalRows)}</span
      >{#if rowsPreview.countOfAdditionalStitches}
        ‎ and <span class="font-semibold">
          {Number.isInteger(rowsPreview.countOfAdditionalStitches)
            ? rowsPreview.countOfAdditionalStitches
            : ` ${Math.round(rowsPreview.countOfAdditionalStitches)}`}
          additional {pluralize(
            {
              singular: 'stitch',
              plural: 'stitches',
            },
            Math.round(rowsPreview.countOfAdditionalStitches),
          )}
        </span>
      {/if}.

      {#if rowsPreview.countOfAdditionalStitches}
        <span class="mt-1 inline-block text-sm">
          Stitches are counted using the parameter's absolute value rounded to
          the nearest non-zero integer. A temperature or height of zero is
          rounded up to one. Any missing values use the custom stitches per {weather.grouping}
          value.
        </span>
      {/if}
    </p>
  {/snippet}
</PreviewInfo>

<div class="w-full"><Preview /></div>

<div
  class="preset-outlined-surface-300-700 card flex flex-col items-start gap-4 p-4"
>
  <p class="text-2xl font-bold">Settings</p>

  {#if previews.active && !previews.active.settings.useSeasonTargets}
    <ToggleSwitchGroup
      groupLabel={`Color Each Row Using the ${capitalizeFirstLetter(weather.grouping)}'s`}
      {targets}
      bind:value={rowsPreview.settings.selectedTargets}
    />
  {/if}

  <div class="w-fit max-w-sm">
    <ToggleSwitch
      label="Seasons <span class='badge bg-tertiary-100-900'>Beta</span>"
      details="Color each row using different weather parameters depending on the season."
      checked={rowsPreview.settings.useSeasonTargets}
      onchange={(e: Event) => {
        const target = e.target as HTMLInputElement;
        if (previews.active)
          previews.active.settings.useSeasonTargets = target.checked;
      }}
    />
    <HelpIcon topic="assigning-seasons">
      {#snippet text()}
        <span class="text-sm">Learn more about seasons</span>
      {/snippet}
    </HelpIcon>
  </div>

  {#if previews.active && previews.active.settings.useSeasonTargets}
    <div class="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
      {#each seasons as season, seasonIndex (seasonIndex)}
        <div class="flex max-w-sm flex-col items-start gap-2">
          <button
            class="btn hover:preset-tonal-surface w-fit gap-1 font-bold whitespace-pre-wrap"
            title="Edit Seasons"
            onclick={() => {
              dialog.trigger({
                type: 'component',
                component: {
                  ref: SeasonEditor,
                  props: {
                    onClose: () => dialog.close(),
                  },
                },
                options: { title: 'Edit Seasons' },
              });
            }}
          >
            {season.label}
            <PencilIcon />
            <span class="text-sm font-normal">
              ({formatDateRange(season.startDate, season.endDate)})
            </span>
          </button>
          <ToggleSwitchGroup
            groupLabel={`Color Each Row Using the ${capitalizeFirstLetter(weather.grouping)}'s`}
            {targets}
            bind:value={rowsPreview.settings.seasonTargets[seasonIndex]}
          />
        </div>
      {/each}
    </div>
  {/if}

  <NumberInputButton
    bind:value={rowsPreview.settings.stitchesPerRow}
    title="Stitches Per Row"
  />

  <label class="label">
    <span class="label-text"
      >Stitches Per {capitalizeFirstLetter(weather.grouping)} Using</span
    >
    <select
      class="select w-fit"
      id="rows-length-param"
      bind:value={rowsPreview.settings.lengthTarget}
    >
      <option value="none">Entire Row Length</option>
      {#each targets as { id, label, icon }, keyIndex (keyIndex)}
        <option value={id}>{icon} {label}</option>
      {/each}
      <option value="custom">Custom Length</option>
    </select>
  </label>

  {#if rowsPreview.settings.lengthTarget === 'custom'}
    <NumberInputButton
      bind:value={rowsPreview.settings.stitchesPerDay}
      title="Stitches Per {capitalizeFirstLetter(weather.grouping)}"
    />
  {/if}

  {#if rowsPreview.countOfAdditionalStitches || rowsPreview.hasDatesOutOfSeasonsRanges}
    <button
      class="btn hover:preset-tonal-surface text-left whitespace-pre-wrap"
      title="Choose a color for any additional stitches"
      onclick={() =>
        dialog.trigger({
          type: 'component',
          component: {
            ref: ChangeColor,
            props: {
              ...withExtraColorDetails(
                rowsPreview.settings.extrasColor,
                rowsPreview.extraColorDetails.accent,
              ),
              onChangeColor: (color: Color) => {
                rowsPreview.settings.extrasColor = color.hex as NonNullable<
                  Color['hex']
                >;
                rowsPreview.extraColorDetails.accent = color;
                dialog.close();
              },
            },
          },
          options: {
            title: 'Accent Color',
            size: 'large',
          },
        })}
    >
      <SpanYarnColorSelectIcon color={rowsPreview.settings.extrasColor} />
      Accent Color (for additional stitches)
    </button>
  {/if}
</div>

<YarnNeededSummary />
